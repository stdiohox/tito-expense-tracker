import type { SupabaseClient } from '@supabase/supabase-js';

import { checkExpense } from '@/db/repo';
import type { SqlDb } from '@/db/sql';

/*
 * Sync with Supabase (Phase 2B, docs/ARCHITECTURE.md §10.5). The phone stays the source the screens
 * read; sync only moves rows between it and the server.
 *
 * 1. Push: for every row with an outbox entry, send the row as it is now (several edits go up once,
 *    and a delete goes up as a tombstone), in batches of at most 200, through push_changes. The
 *    server applies a row when it is new or its version is higher. Sent outbox entries are cleared;
 *    entries written while the call was in flight stay for the next push.
 * 2. Rows the server skipped (it had a newer or equal version, i.e. another phone changed them) are
 *    fetched and the server's copy is kept here, so every phone ends up the same.
 * 3. Pull: everything after the last revision seen, in pages of at most 500, applied when the
 *    server's version is higher. Pulled rows never go into the outbox.
 * 4. A different account on this phone: the previous account's rows are cleared first (they are
 *    on the server), and its cursor too.
 *
 * Database work runs through `exec` (the store's write queue), the network outside it, so saving on
 * the phone never waits for the network.
 */

type Client = Pick<SupabaseClient, 'rpc' | 'from'>;
export type Exec = <T>(task: (db: SqlDb) => Promise<T>) => Promise<T>;
type Entity = 'expense' | 'category' | 'setting';
type Row = Record<string, unknown>;

const CURRENCY_CODE = /^[A-Z]{3}$/;
const TABLE: Record<Entity, 'expenses' | 'categories' | 'settings'> = { expense: 'expenses', category: 'categories', setting: 'settings' };
export const PUSH_BATCH = 200;
export const PULL_PAGE = 500;

/** Device-only bookkeeping, kept in the settings table but never synced. */
const CURSOR = 'syncCursor';
const OWNER = 'syncUserId';

export type SyncResult = { pushed: number; pulled: number; skipped: number };

async function getMeta(db: SqlDb, id: string): Promise<unknown> {
  const r = await db.getFirstAsync<{ value: string }>(`SELECT value FROM settings WHERE id = ?`, id);
  if (!r) return undefined;
  try {
    return JSON.parse(r.value);
  } catch {
    return undefined;
  }
}

async function setMeta(db: SqlDb, id: string, value: unknown): Promise<void> {
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO settings (id, value, created_at, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, deleted_at = NULL`,
    id,
    JSON.stringify(value),
    now,
    now,
  );
}

/** The row as the server stores it (booleans as booleans, settings' value as JSON). */
function toServer(entity: Entity, row: Row): Row {
  if (entity === 'category') return { ...row, built_in: row.built_in === 1 || row.built_in === true, hidden: row.hidden === 1 || row.hidden === true };
  if (entity === 'setting') {
    let value: unknown = null;
    try {
      value = JSON.parse(String(row.value));
    } catch {
      value = null;
    }
    return { ...row, value };
  }
  return row;
}

const COLUMNS: Record<Entity, string> = {
  expense: 'id, amount, currency, category_id, day, note, version, created_at, updated_at, deleted_at',
  category: 'id, name, icon, budget, budget_currency, built_in, hidden, position, version, created_at, updated_at, deleted_at',
  setting: 'id, value, version, created_at, updated_at, deleted_at',
};

type Change = { entity: Entity; id: string; row: Row };

/** The current row for every entity with an outbox entry, and the last outbox id covered. */
async function collect(db: SqlDb): Promise<{ changes: Change[]; upTo: number }> {
  const pending = await db.getAllAsync<{ entity: string; entity_id: string; last: number }>(
    `SELECT entity, entity_id, MAX(id) AS last FROM outbox WHERE deleted_at IS NULL GROUP BY entity, entity_id ORDER BY last LIMIT ${PUSH_BATCH}`,
  );
  const changes: Change[] = [];
  let upTo = 0;
  for (const p of pending) {
    const entity = p.entity as Entity;
    if (!(entity in TABLE)) continue;
    upTo = Math.max(upTo, p.last);
    const row = await db.getFirstAsync<Row>(`SELECT ${COLUMNS[entity]} FROM ${TABLE[entity]} WHERE id = ?`, p.entity_id);
    if (row) changes.push({ entity, id: p.entity_id, row: toServer(entity, row) });
  }
  return { changes, upTo };
}

/** Clears the outbox entries a push covered (not ones written after it started). */
async function markSent(db: SqlDb, changes: Change[], upTo: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const c of changes) await db.runAsync(`DELETE FROM outbox WHERE entity = ? AND entity_id = ? AND id <= ?`, c.entity, c.id, upTo);
  });
}

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

/** Writes a server row into this phone's table when it is newer (or `force`). Never touches the outbox. */
async function applyRow(db: SqlDb, entity: Entity, r: Row, force = false): Promise<boolean> {
  const id = String(r.id ?? '');
  if (!id) return false;
  const local = await db.getFirstAsync<{ version: number }>(`SELECT version FROM ${TABLE[entity]} WHERE id = ?`, id);
  const version = Number(r.version ?? 1);
  if (local && !force && version <= local.version) return false;
  const created = num(r.created_at) ?? Date.now();
  const updated = num(r.updated_at) ?? created;
  const deleted = num(r.deleted_at);

  if (entity === 'expense') {
    const day = String(r.day ?? '').slice(0, 10);
    try {
      checkExpense({ amount: Number(r.amount), currency: String(r.currency) as never, day: day as never, categoryId: String(r.category_id) });
    } catch {
      return false; // A row this build can't show is left on the server, untouched.
    }
    await db.runAsync(
      `INSERT INTO expenses (id, amount, currency, category_id, day, note, version, created_at, updated_at, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET amount = excluded.amount, currency = excluded.currency, category_id = excluded.category_id, day = excluded.day,
           note = excluded.note, version = excluded.version, updated_at = excluded.updated_at, deleted_at = excluded.deleted_at`,
      id, Number(r.amount), String(r.currency), String(r.category_id), day, String(r.note ?? ''), version, created, updated, deleted,
    );
  } else if (entity === 'category') {
    const budget = num(r.budget);
    await db.runAsync(
      `INSERT INTO categories (id, name, icon, budget, budget_currency, built_in, hidden, position, version, created_at, updated_at, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET name = excluded.name, icon = excluded.icon, budget = excluded.budget, budget_currency = excluded.budget_currency,
           built_in = excluded.built_in, hidden = excluded.hidden, position = excluded.position, version = excluded.version,
           updated_at = excluded.updated_at, deleted_at = excluded.deleted_at`,
      id, String(r.name ?? ''), String(r.icon ?? 'other'), budget, budget !== null && r.budget_currency && CURRENCY_CODE.test(String(r.budget_currency)) ? String(r.budget_currency) : null,
      r.built_in ? 1 : 0, r.hidden ? 1 : 0, Number(r.position ?? 0), version, created, updated, deleted,
    );
  } else {
    if (id === CURSOR || id === OWNER || id === 'signedIn' || id === 'setupStep') return false; // device-only, never from the server
    await db.runAsync(
      `INSERT INTO settings (id, value, version, created_at, updated_at, deleted_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET value = excluded.value, version = excluded.version, updated_at = excluded.updated_at, deleted_at = excluded.deleted_at`,
      id, JSON.stringify(r.value ?? null), version, created, updated, deleted,
    );
  }
  return true;
}

/** Clears the previous account's rows (they are on the server) when another account signs in here. */
async function claimFor(db: SqlDb, userId: string): Promise<boolean> {
  const owner = await getMeta(db, OWNER);
  if (owner === userId) return false;
  await db.withTransactionAsync(async () => {
    if (typeof owner === 'string') {
      await db.runAsync(`DELETE FROM expenses`);
      await db.runAsync(`DELETE FROM outbox`);
      await db.runAsync(`DELETE FROM categories WHERE built_in = 0`);
      // Starters stay, back at version 1, so the new account's own copies (if any) win on pull.
      await db.runAsync(`UPDATE categories SET version = 1, budget = NULL, budget_currency = NULL, hidden = 0, deleted_at = NULL`);
    }
    await setMeta(db, OWNER, userId);
    await setMeta(db, CURSOR, 0);
  });
  return typeof owner === 'string';
}

function rpcError(error: { message?: string } | null): Error {
  return new Error(error?.message ?? 'Sync failed');
}

/**
 * One full sync: push everything waiting, take the server's copy of anything it refused, then pull.
 * Throws on a network or server error (the caller retries later); the phone's data is never lost.
 */
export async function syncOnce(exec: Exec, client: Client, userId: string): Promise<SyncResult & { switchedAccount: boolean }> {
  const switchedAccount = await exec((db) => claimFor(db, userId));
  const result: SyncResult = { pushed: 0, pulled: 0, skipped: 0 };

  // 1–2. Push, batch by batch, until nothing is waiting.
  for (let round = 0; round < 1000; round++) {
    const { changes, upTo } = await exec((db) => collect(db));
    if (!changes.length) {
      if (upTo) await exec((db) => db.runAsync(`DELETE FROM outbox WHERE id <= ?`, upTo).then(() => undefined));
      break;
    }
    const { data, error } = await client.rpc('push_changes', { changes });
    if (error) throw rpcError(error);
    const skipped = ((data as { skipped?: { entity: Entity; id: string }[] } | null)?.skipped ?? []).filter((s) => s.entity in TABLE);
    // The server's copy of what it refused, fetched before the outbox entries are cleared.
    const fetched: { entity: Entity; row: Row }[] = [];
    for (const entity of Object.keys(TABLE) as Entity[]) {
      const ids = skipped.filter((s) => s.entity === entity).map((s) => s.id);
      if (!ids.length) continue;
      const { data: rows, error: e } = await client.from(TABLE[entity]).select('*').in('id', ids);
      if (e) throw rpcError(e);
      for (const row of (rows ?? []) as Row[]) fetched.push({ entity, row });
    }
    await exec(async (db) => {
      await markSent(db, changes, upTo);
      for (const f of fetched) await applyRow(db, f.entity, f.row, true);
    });
    result.pushed += changes.length - skipped.length;
    result.skipped += skipped.length;
  }

  // 3. Pull, page by page, from the last revision seen.
  for (let page = 0; page < 10000; page++) {
    const since = Number((await exec((db) => getMeta(db, CURSOR))) ?? 0) || 0;
    const { data, error } = await client.rpc('pull_changes', { since, page_size: PULL_PAGE });
    if (error) throw rpcError(error);
    const rows = ((data as { rows?: { entity: Entity; row: Row }[] } | null)?.rows ?? []).filter((x) => x.entity in TABLE);
    if (!rows.length) break;
    const last = Math.max(...rows.map((x) => Number(x.row.revision ?? 0)));
    const applied = await exec(async (db) => {
      let n = 0;
      await db.withTransactionAsync(async () => {
        for (const x of rows) if (await applyRow(db, x.entity, x.row)) n++;
        // The cursor moves in the same transaction as the rows, so a crash can't skip any.
        await setMeta(db, CURSOR, last);
      });
      return n;
    });
    result.pulled += applied;
    if (rows.length < PULL_PAGE) break;
  }

  return { ...result, switchedAccount };
}

/** Whether anything is waiting to be sent. */
export async function hasPending(db: SqlDb): Promise<boolean> {
  const r = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM outbox WHERE deleted_at IS NULL`);
  return (r?.n ?? 0) > 0;
}

/** Retry delay after `failures` failed syncs in a row: 1 s, 2 s, 4 s … up to 5 minutes, with jitter. */
export function backoff(failures: number, random: () => number = Math.random): number {
  const base = Math.min(300_000, 1000 * 2 ** Math.max(0, failures - 1));
  return Math.round(base * (0.5 + random() * 0.5));
}
