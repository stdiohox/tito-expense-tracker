import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { monthName } from '@/domain/dates';
import { currencyInfo, formatMoney } from '@/domain/money';
import type { MonthSummary } from '@/domain/summary';
import type { Category, CurrencyCode, Expense, MonthKey } from '@/domain/types';

/*
 * Export: the expenses as a spreadsheet (CSV), and a month's report as a PDF. Both are made on the
 * phone and handed to the share sheet (email, WhatsApp, Files, Drive…). Nothing is uploaded.
 * The builders are pure, so tests check exactly what goes into the files.
 */

// ---------------------------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------------------------

/** One CSV field: quoted when it holds a comma, quote or line break; formulas defused for spreadsheets. */
export function csvField(value: string): string {
  // A cell starting with = + - @ is run as a formula by Excel and Sheets; a leading ' keeps it text.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Minor units as a plain decimal in the currency's own decimals: 450000 NGN → "4500.00", 1200 JPY → "1200". */
export function plainAmount(minor: number, currency: CurrencyCode): string {
  const d = currencyInfo(currency).decimals;
  if (d === 0) return String(minor);
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  const unit = 10 ** d;
  return `${sign}${Math.floor(abs / unit)}.${String(abs % unit).padStart(d, '0')}`;
}

/** Every expense as CSV: Date, Category, Amount, Currency, Note. Newest first, as given. */
export function expensesToCsv(expenses: readonly Expense[], categories: readonly Category[]): string {
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const rows = [['Date', 'Category', 'Amount', 'Currency', 'Note']];
  for (const e of expenses) rows.push([e.day, names.get(e.categoryId) ?? e.categoryId, plainAmount(e.amount, e.currency), e.currency, e.note]);
  // A byte-order mark so Excel opens ₦, € and accents correctly; CRLF line ends, as CSV expects.
  return '﻿' + rows.map((r) => r.map(csvField).join(',')).join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------------------------------------
// PDF report
// ---------------------------------------------------------------------------------------------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export type ReportInput = {
  month: MonthKey;
  summary: MonthSummary;
  /** Last month's total in the same currency, for the comparison line (null when there's nothing to compare). */
  lastMonthTotal: number | null;
  budgets: { category: Category; spent: number; budget: number }[];
  /** The person's name for the header, or ''. */
  name: string;
};

/** The month's report as a self-contained A4 HTML page (the app's blues, no external files). */
export function monthReportHtml({ month, summary, lastMonthTotal, budgets, name }: ReportInput): string {
  const cur = summary.currency;
  const money = (n: number) => esc(formatMoney(n, cur));
  const title = `${monthName(month)} ${month.slice(0, 4)}`;
  let compare = '';
  if (lastMonthTotal !== null && lastMonthTotal > 0) {
    const d = summary.total - lastMonthTotal;
    const pct = Math.round((Math.abs(d) / lastMonthTotal) * 100);
    compare = d === 0 ? 'The same as last month.' : `${pct}% ${d > 0 ? 'more' : 'less'} than last month (${money(lastMonthTotal)}).`;
  }
  const cats = summary.byCategory
    .map((b) => {
      const share = summary.total > 0 ? Math.round((b.total / summary.total) * 100) : 0;
      return `<tr><td>${esc(b.category.name)}</td><td class="n">${b.count}</td><td class="n">${money(b.total)}</td><td class="n">${share}%</td></tr>`;
    })
    .join('');
  const buds = budgets
    .map((b) => {
      const over = b.spent > b.budget;
      const pct = Math.min(100, Math.round((b.spent / b.budget) * 100));
      const words = over ? `${money(b.spent - b.budget)} over` : `${money(b.budget - b.spent)} left`;
      return `<tr><td>${esc(b.category.name)}</td><td class="n">${money(b.spent)} of ${money(b.budget)}</td><td class="bar"><div class="track"><div class="fill${over ? ' over' : ''}" style="width:${pct}%"></div></div></td><td class="n${over ? ' overtext' : ''}">${words}</td></tr>`;
    })
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>TET · ${esc(title)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #141033; margin: 0; }
  .hero { background: linear-gradient(135deg, #E2EEFD 0%, #CBE9FD 55%, #9FCDF8 100%); border-radius: 18px; padding: 22px 24px; }
  .brand { font-weight: 700; letter-spacing: 3px; font-size: 13px; color: #2631AD; }
  h1 { font-size: 26px; margin: 6px 0 2px; }
  .total { font-size: 34px; font-weight: 700; margin: 10px 0 2px; font-variant-numeric: tabular-nums; }
  .muted { color: #4D4E74; font-size: 13px; }
  h2 { font-size: 15px; margin: 24px 0 8px; color: #2631AD; text-transform: uppercase; letter-spacing: 1px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  td, th { padding: 8px 6px; border-bottom: 1px solid #E1E7F3; text-align: left; }
  th { color: #69698B; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
  .n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .bar { width: 28%; }
  .track { height: 8px; border-radius: 4px; background: #E1E7F3; overflow: hidden; }
  .fill { height: 100%; border-radius: 4px; background: linear-gradient(90deg, #2631AD, #2F5BE7); }
  .fill.over { background: #7A1F3D; }
  .overtext { color: #7A1F3D; font-weight: 600; }
  .foot { margin-top: 28px; color: #69698B; font-size: 11px; }
</style></head><body>
  <div class="hero">
    <div class="brand">TET</div>
    <h1>${esc(title)}</h1>
    ${name ? `<div class="muted">${esc(name)}</div>` : ''}
    <div class="total">${money(summary.total)}</div>
    <div class="muted">${summary.count} ${summary.count === 1 ? 'payment' : 'payments'} in ${esc(currencyInfo(cur).name)}${compare ? ` · ${esc(compare)}` : ''}</div>
  </div>
  <h2>Where it went</h2>
  ${cats ? `<table><tr><th>Category</th><th class="n">Payments</th><th class="n">Spent</th><th class="n">Share</th></tr>${cats}</table>` : '<p class="muted">Nothing logged this month.</p>'}
  ${buds ? `<h2>Budgets</h2><table><tr><th>Category</th><th class="n">Spent</th><th></th><th class="n"></th></tr>${buds}</table>` : ''}
  ${summary.otherCurrencies.length ? `<p class="muted">Also this month, never converted: ${summary.otherCurrencies.map((o) => esc(formatMoney(o.total, o.currency))).join(', ')}.</p>` : ''}
  <div class="foot">Made with TET, Tito Finance Expense Tracker.</div>
</body></html>`;
}

// ---------------------------------------------------------------------------------------------
// Sharing
// ---------------------------------------------------------------------------------------------

export type ShareResult = { ok: true } | { ok: false; message: string };

/** Writes the CSV to the cache and opens the share sheet (on the web: downloads it). */
export async function shareCsv(csv: string, fileName: string): Promise<ShareResult> {
  try {
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      return { ok: true };
    }
    if (!(await Sharing.isAvailableAsync())) return { ok: false, message: 'Sharing isn’t available on this phone.' };
    const file = new File(Paths.cache, fileName);
    if (file.exists) file.delete();
    file.create();
    file.write(csv);
    await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: 'Export expenses' });
    return { ok: true };
  } catch {
    return { ok: false, message: 'The export couldn’t be made. Try again.' };
  }
}

/** Makes the PDF and opens the share sheet (on the web: opens the print dialog, to save as PDF). */
export async function sharePdf(html: string, fileName: string): Promise<ShareResult> {
  try {
    if (Platform.OS === 'web') {
      await Print.printAsync({ html });
      return { ok: true };
    }
    if (!(await Sharing.isAvailableAsync())) return { ok: false, message: 'Sharing isn’t available on this phone.' };
    const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
    // Give the file a readable name (printToFileAsync picks a random one).
    const named = new File(Paths.cache, fileName);
    if (named.exists) named.delete();
    new File(uri).move(named);
    await Sharing.shareAsync(named.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Share report' });
    return { ok: true };
  } catch {
    return { ok: false, message: 'The report couldn’t be made. Try again.' };
  }
}
