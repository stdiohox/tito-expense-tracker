#!/usr/bin/env node
/*
 * Moves the Tito Expense Tracker web app's users and expenses into Pockitly's Supabase.
 *
 *   node scripts/import-web-users.mjs [--apply] [--users <users.csv>] [--expenses <expenses.csv>]
 *
 * The files default to users.csv and expenses.csv in your Downloads folder.
 *
 * Without --apply it is a dry run: it reads both files, checks every row and reports what it would
 * do, writing nothing. With --apply it:
 *   - creates each account, already confirmed, with the SAME password (the web app's bcrypt hash is
 *     handed to Supabase as it is; the password itself is never known), and the first and last name
 *     (the sign-up trigger copies them into profiles);
 *   - leaves an account that already exists in Pockitly as it is (its password and name stay), and
 *     adds the web expenses to it;
 *   - adds the expenses in Naira (NGN), in the matching built-in category, with the description as
 *     the note. Expense ids are "web-<old id>", so running it again updates instead of duplicating.
 * Skipped: expenses dated before 2000 or after today, and amounts over ₦10,000,000 (typing mistakes).
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY in the environment (Supabase > Project Settings > API keys >
 * service_role / secret). Set it in your own terminal only; never commit it or paste it in a chat.
 * The project URL comes from .env.local. A report (counts and problem rows, no passwords) is written
 * next to the users file.
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const APPLY = args.includes('--apply');
const usersPath = arg('--users') ?? join(homedir(), 'Downloads', 'users.csv');
const expensesPath = arg('--expenses') ?? join(homedir(), 'Downloads', 'expenses.csv');

const MAX_AMOUNT = 10_000_000; // naira
const MIN_DAY = '2000-01-01';
const TODAY = new Date().toISOString().slice(0, 10);

/** The web app's category names → Pockitly's built-in category ids (src/domain/categories.ts). */
const CATEGORY = {
  'Rent & Housing': 'rent',
  'Food & Groceries': 'food',
  Transportation: 'transport',
  'Bills & Utilities': 'bills',
  'Airtime & Data': 'airtime',
  'Family Support': 'family',
  'Faith & Giving': 'faith',
  'Personal Care': 'personal',
  Health: 'health',
  Entertainment: 'entertainment',
  Shopping: 'shopping',
  Other: 'other',
};

/** A small CSV reader (quoted fields, commas and newlines inside quotes, "" escapes). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((r) => r.some((v) => v !== ''));
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

/** "2026-11-05 15:27:23.281263+00" → milliseconds. */
function toMillis(s) {
  const iso = s.replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d\d)$/, '$1:00');
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : Date.now();
}

function readEnvUrl() {
  try {
    const env = readFileSync(join(process.cwd(), '.env.local'), 'utf8');
    return env.match(/^EXPO_PUBLIC_SUPABASE_URL=(.+)$/m)?.[1].trim();
  } catch {
    return undefined;
  }
}

const users = parseCsv(readFileSync(usersPath, 'utf8'));
const expenses = parseCsv(readFileSync(expensesPath, 'utf8'));

// ---- Check every row (dry run and real run alike).
const report = { mode: APPLY ? 'apply' : 'dry run', users: users.length, expenses: expenses.length, skipped: [], problems: [] };
const byOldId = new Map(users.map((u) => [u.id, u]));
const plan = [];
for (const e of expenses) {
  const amount = Number(e.amount);
  const day = (e.date ?? '').slice(0, 10);
  const category = CATEGORY[e.category];
  const why =
    !byOldId.has(e.user_id) ? 'unknown user'
    : !Number.isFinite(amount) || amount <= 0 ? 'no amount'
    : amount > MAX_AMOUNT ? 'amount over ₦10 million'
    : !/^\d{4}-\d{2}-\d{2}$/.test(day) ? 'no date'
    : day < MIN_DAY || day > TODAY ? 'date out of range'
    : !category ? `unknown category "${e.category}"`
    : null;
  if (why) {
    report.skipped.push({ expense: e.id, reason: why });
    continue;
  }
  plan.push({
    oldUser: e.user_id,
    row: {
      id: `web-${e.id}`,
      amount: Math.round(amount * 100), // kobo
      currency: 'NGN',
      category_id: category,
      day,
      note: (e.description ?? '').replace(/\s+/g, ' ').slice(0, 120),
      version: 1,
      created_at: toMillis(e.created_at ?? ''),
      updated_at: toMillis(e.updated_at ?? e.created_at ?? ''),
    },
  });
}
const badUsers = users.filter((u) => !/^\S+@\S+\.\S+$/.test(u.email) || !/^\$2[aby]\$\d\d\$.{53}$/.test(u.password_hash));
for (const u of badUsers) report.problems.push({ user: u.id, reason: 'email or password hash not usable' });
report.expensesToImport = plan.length;

const out = join(dirname(usersPath), `pockitly-import-report-${APPLY ? 'apply' : 'dry-run'}.json`);
const save = () => writeFileSync(out, JSON.stringify(report, null, 2));

console.log(`${users.length} users, ${expenses.length} expenses read.`);
console.log(`${plan.length} expenses to import, ${report.skipped.length} skipped, ${badUsers.length} users with a problem.`);

if (!APPLY) {
  save();
  console.log(`Dry run only: nothing was written. Report: ${out}`);
  console.log('Run again with --apply to import.');
  process.exit(0);
}

// ---- The real run.
const url = readEnvUrl();
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing the Supabase URL (.env.local) or SUPABASE_SERVICE_ROLE_KEY (environment).');
  process.exit(1);
}
const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

// Accounts that already exist, by email (so a re-run, or someone who already joined Pockitly, is
// matched instead of failing).
const existing = new Map();
for (let page = 1; ; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw error;
  for (const u of data.users) if (u.email) existing.set(u.email.toLowerCase(), u.id);
  if (data.users.length < 1000) break;
}

const newId = new Map(); // old web user id → Supabase user id
let created = 0;
let matched = 0;
for (const u of users) {
  if (badUsers.includes(u)) continue;
  const email = u.email.trim().toLowerCase();
  const have = existing.get(email);
  if (have) {
    newId.set(u.id, have);
    matched++;
    continue;
  }
  const { data, error } = await db.auth.admin.createUser({
    email,
    password_hash: u.password_hash,
    email_confirm: true,
    user_metadata: { first_name: u.first_name, last_name: u.last_name, imported_from: 'tito-web' },
  });
  if (error || !data.user) {
    report.problems.push({ user: u.id, reason: `account not created: ${error?.message ?? 'unknown'}` });
    continue;
  }
  newId.set(u.id, data.user.id);
  existing.set(email, data.user.id);
  created++;
  if (created % 25 === 0) console.log(`  ${created} accounts created…`);
}
report.accountsCreated = created;
report.accountsAlreadyThere = matched;

const rows = plan.filter((p) => newId.has(p.oldUser)).map((p) => ({ ...p.row, user_id: newId.get(p.oldUser) }));
let imported = 0;
for (let i = 0; i < rows.length; i += 500) {
  const batch = rows.slice(i, i + 500);
  const { error } = await db.from('expenses').upsert(batch, { onConflict: 'user_id,id' });
  if (error) report.problems.push({ batch: i / 500, reason: `expenses not saved: ${error.message}` });
  else imported += batch.length;
}
report.expensesImported = imported;
save();
console.log(`Done: ${created} accounts created, ${matched} already there, ${imported} expenses imported.`);
console.log(`Report: ${out}`);
