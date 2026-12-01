import { describe, expect, it } from '@jest/globals';

import * as profile from '@/db/profile';
import { openDatabase } from '@/db/open';
import * as repo from '@/db/repo';
import type { SqlDb } from '@/db/sql';
import type { Category, Expense } from '@/domain/types';

import { backoff, hasPending, syncOnce, type Exec } from '../sync';

/*
 * Sync against a fake server that follows the same rules as supabase/migrations/0001
 * (push_changes applies a row when it is new or its version is higher; pull_changes returns one
 * revision-ordered stream per account), and the phones' real SQLite databases.
 */

type Row = Record<string, unknown>;
const TABLES = { expense: 'expenses', category: 'categories', setting: 'settings' } as const;
type Entity = keyof typeof TABLES;

function fakeServer() {
  let revision = 0;
  const tables: Record<string, Map<string, Row>> = { expenses: new Map(), categories: new Map(), settings: new Map() };
  let calls = 0;
  let offline = false;
  const clientFor = (userId: string) => ({
    rpc: async (name: string, args: Record<string, unknown>) => {
      calls++;
      if (offline) return { data: null, error: { message: 'Network request failed' } };
      if (name === 'push_changes') {
        const changes = args.changes as { entity: Entity; id: string; row: Row }[];
        expect(changes.length).toBeLessThanOrEqual(200);
        const skipped: { entity: Entity; id: string }[] = [];
        let applied = 0;
        for (const c of changes) {
          const t = tables[TABLES[c.entity]];
          const key = `${userId}|${c.id}`;
          const current = t.get(key);
          if (!current || Number(c.row.version) > Number(current.version)) {
            t.set(key, { ...c.row, user_id: userId, revision: ++revision });
            applied++;
          } else skipped.push({ entity: c.entity, id: c.id });
        }
        return { data: { applied, skipped }, error: null };
      }
      if (name === 'pull_changes') {
        const since = Number(args.since);
        const size = Math.min(Number(args.page_size ?? 500), 500);
        const all: { entity: Entity; row: Row; rev: number }[] = [];
        for (const [entity, table] of Object.entries(TABLES) as [Entity, string][]) {
          for (const row of tables[table].values()) {
            if (row.user_id === userId && Number(row.revision) > since) all.push({ entity, row, rev: Number(row.revision) });
          }
        }
        all.sort((a, b) => a.rev - b.rev);
        return { data: { rows: all.slice(0, size).map(({ entity, row }) => ({ entity, row })) }, error: null };
      }
      throw new Error(`unknown rpc ${name}`);
    },
    from: (table: string) => ({
      select: () => ({
        in: async (_col: string, ids: string[]) => ({
          data: [...tables[table].values()].filter((r) => r.user_id === userId && ids.includes(String(r.id))),
          error: null,
        }),
      }),
    }),
  });
  return {
    tables,
    client: (userId: string) => clientFor(userId) as unknown as Parameters<typeof syncOnce>[1],
    /** Another phone's change, made straight on the server. */
    put(userId: string, entity: Entity, row: Row) {
      tables[TABLES[entity]].set(`${userId}|${row.id}`, { ...row, user_id: userId, revision: ++revision });
    },
    rows(userId: string, entity: Entity) {
      return [...tables[TABLES[entity]].values()].filter((r) => r.user_id === userId);
    },
    get calls() {
      return calls;
    },
    setOffline(v: boolean) {
      offline = v;
    },
  };
}

let n = 0;
const expense = (over: Partial<Expense> = {}): Expense => {
  n += 1;
  return { id: `e${n}-${Math.random()}`, amount: 1_000_00, currency: 'NGN', categoryId: 'food', day: '2026-11-03' as Expense['day'], note: '', createdAt: 1_000 + n, updatedAt: 1_000 + n, ...over };
};
const phone = async (): Promise<{ db: SqlDb; exec: Exec }> => {
  const db = await openDatabase(`sync-${Math.random()}.db`);
  await profile.seedCategories(db, [{ id: 'food', name: 'Food', icon: 'food', budget: null, builtIn: true } as Category], 1);
  return { db, exec: (task) => task(db) };
};
const liveExpenses = (db: SqlDb) => db.getAllSync<{ id: string; amount: number; note: string }>(`SELECT id, amount, note FROM expenses WHERE deleted_at IS NULL ORDER BY id`);

describe('push and pull', () => {
  it('sends 5 expenses added offline exactly once, and empties the outbox', async () => {
    const server = fakeServer();
    const a = await phone();
    for (let i = 0; i < 5; i++) await repo.insertExpense(a.db, expense());
    expect(await hasPending(a.db)).toBe(true);

    const r = await syncOnce(a.exec, server.client('ada'), 'ada');
    expect(r.pushed).toBe(5);
    expect(server.rows('ada', 'expense')).toHaveLength(5);
    expect(await hasPending(a.db)).toBe(false);

    // A retry (the app syncing again) changes nothing.
    await syncOnce(a.exec, server.client('ada'), 'ada');
    expect(server.rows('ada', 'expense')).toHaveLength(5);
  });

  it('brings the same expenses to a second phone signed in to the account', async () => {
    const server = fakeServer();
    const a = await phone();
    for (let i = 0; i < 5; i++) await repo.insertExpense(a.db, expense());
    await syncOnce(a.exec, server.client('ada'), 'ada');

    const b = await phone();
    const r = await syncOnce(b.exec, server.client('ada'), 'ada');
    expect(r.pulled).toBe(5);
    expect(liveExpenses(b.db).map((e) => e.id).sort()).toEqual(liveExpenses(a.db).map((e) => e.id).sort());
    expect(await hasPending(b.db)).toBe(false); // pulled rows never go back up
  });

  it('sends several edits as the latest row, and a delete reaches the other phone as a tombstone', async () => {
    const server = fakeServer();
    const a = await phone();
    const b = await phone();
    const e = expense({ note: 'first' });
    await repo.insertExpense(a.db, e);
    await repo.updateExpense(a.db, { ...e, note: 'second', updatedAt: 5_000 });
    await repo.updateExpense(a.db, { ...e, note: 'third', updatedAt: 6_000 });
    await syncOnce(a.exec, server.client('ada'), 'ada');
    expect(server.rows('ada', 'expense')).toEqual([expect.objectContaining({ id: e.id, note: 'third', version: 3 })]);

    await syncOnce(b.exec, server.client('ada'), 'ada');
    expect(liveExpenses(b.db)).toEqual([expect.objectContaining({ id: e.id, note: 'third' })]);

    await repo.deleteExpense(a.db, e.id, 7_000);
    await syncOnce(a.exec, server.client('ada'), 'ada');
    await syncOnce(b.exec, server.client('ada'), 'ada');
    expect(liveExpenses(b.db)).toEqual([]);
  });

  it('an Undo after a delete wins on every phone', async () => {
    const server = fakeServer();
    const a = await phone();
    const b = await phone();
    const e = expense();
    await repo.insertExpense(a.db, e);
    await syncOnce(a.exec, server.client('ada'), 'ada');
    await syncOnce(b.exec, server.client('ada'), 'ada');
    await repo.deleteExpense(a.db, e.id, 7_000);
    await repo.restoreExpense(a.db, e.id, 7_001);
    await syncOnce(a.exec, server.client('ada'), 'ada');
    await syncOnce(b.exec, server.client('ada'), 'ada');
    expect(liveExpenses(b.db).map((x) => x.id)).toEqual([e.id]);
  });

  it('when two phones edit the same expense, both end with the server’s copy', async () => {
    const server = fakeServer();
    const a = await phone();
    const b = await phone();
    const e = expense({ note: 'start' });
    await repo.insertExpense(a.db, e);
    await syncOnce(a.exec, server.client('ada'), 'ada');
    await syncOnce(b.exec, server.client('ada'), 'ada');

    await repo.updateExpense(a.db, { ...e, note: 'from A', updatedAt: 9_000 });
    await repo.updateExpense(b.db, { ...e, note: 'from B', updatedAt: 9_001 });
    await syncOnce(a.exec, server.client('ada'), 'ada'); // A gets there first
    const r = await syncOnce(b.exec, server.client('ada'), 'ada');
    expect(r.skipped).toBe(1);
    expect(liveExpenses(b.db)[0].note).toBe('from A');
    expect(liveExpenses(a.db)[0].note).toBe('from A');
    expect(await hasPending(b.db)).toBe(false);
  });

  it('syncs category budgets and settings both ways', async () => {
    const server = fakeServer();
    const a = await phone();
    const b = await phone();
    await profile.saveCategory(a.db, { id: 'food', name: 'Food', icon: 'food', budget: 50_000_00, budgetCurrency: 'NGN', builtIn: true } as Category, 2_000);
    await profile.saveSettings(a.db, { currency: 'USD' }, 2_000, true);
    await syncOnce(a.exec, server.client('ada'), 'ada');

    await syncOnce(b.exec, server.client('ada'), 'ada');
    expect(profile.loadCategories(b.db).find((c) => c.id === 'food')).toEqual(expect.objectContaining({ budget: 50_000_00, budgetCurrency: 'NGN' }));
    expect(profile.loadSettings(b.db).currency).toBe('USD');
  });

  it('pulls a large history in pages without skipping a row', async () => {
    const server = fakeServer();
    for (let i = 0; i < 1_234; i++) {
      server.put('ada', 'expense', { id: `big${i}`, amount: 100 + i, currency: 'NGN', category_id: 'food', day: '2026-10-01', note: '', version: 1, created_at: i, updated_at: i, deleted_at: null });
    }
    const a = await phone();
    const r = await syncOnce(a.exec, server.client('ada'), 'ada');
    expect(r.pulled).toBe(1_234);
    expect(liveExpenses(a.db)).toHaveLength(1_234);
  });
});

describe('accounts on one phone', () => {
  it('never shows one account’s expenses to another', async () => {
    const server = fakeServer();
    const a = await phone();
    await repo.insertExpense(a.db, expense({ note: 'ada only' }));
    await syncOnce(a.exec, server.client('ada'), 'ada');

    // Bola signs in on the same phone: Ada's rows leave the phone (they're safe on the server).
    const r = await syncOnce(a.exec, server.client('bola'), 'bola');
    expect(r.switchedAccount).toBe(true);
    expect(liveExpenses(a.db)).toEqual([]);
    expect(server.rows('bola', 'expense')).toEqual([]);

    // And back: Ada's come down again.
    await syncOnce(a.exec, server.client('ada'), 'ada');
    expect(liveExpenses(a.db).map((e) => e.note)).toEqual(['ada only']);
  });
});

describe('failures', () => {
  it('keeps everything on the phone when the network fails, and sends it later', async () => {
    const server = fakeServer();
    const a = await phone();
    for (let i = 0; i < 3; i++) await repo.insertExpense(a.db, expense());
    server.setOffline(true);
    await expect(syncOnce(a.exec, server.client('ada'), 'ada')).rejects.toThrow('Network request failed');
    expect(await hasPending(a.db)).toBe(true);
    expect(liveExpenses(a.db)).toHaveLength(3);

    server.setOffline(false);
    await syncOnce(a.exec, server.client('ada'), 'ada');
    expect(server.rows('ada', 'expense')).toHaveLength(3);
  });

  it('backs off 1 s, 2 s, 4 s … up to 5 minutes, with jitter', () => {
    expect(backoff(1, () => 1)).toBe(1_000);
    expect(backoff(3, () => 1)).toBe(4_000);
    expect(backoff(30, () => 1)).toBe(300_000);
    expect(backoff(3, () => 0)).toBe(2_000);
  });
});
