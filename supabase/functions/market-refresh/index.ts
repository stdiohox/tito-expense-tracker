// Pockitly: fills the Invest tab from EODHD (paid plan). Called by Supabase Cron:
//
//   ?mode=daily  once a day after the US close (about 22:30 UTC). Adds any new Nigerian Exchange
//                stock, hides ones that stopped trading, stores the day's closes for every stock
//                (two bulk requests), then works out each stock's close, change and 52-week range.
//   ?mode=live   every 15 minutes. While the US market is open, updates US prices with EODHD's
//                delayed quotes (about 15 minutes behind). Nigerian prices are end of day only:
//                EODHD has no intraday data for the Nigerian Exchange.
//
// Every run also fills the price history of up to BACKFILL stocks that have none yet, so a new
// stock gets its chart within an hour or two.
//
// It answers at once ("started") and does the work in the background (EdgeRuntime.waitUntil): the
// cron's HTTP request gives up after a few seconds, and a run takes longer than that. Each run's
// result is written to the function's logs (Edge Functions > market-refresh > Logs).
//
// Secrets: EODHD_API_KEY (EODHD), CRON_SECRET (any long random string; the cron jobs send it in the
// x-cron-secret header). SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Deploy with "Verify JWT" off: the cron secret is the check.

import { createClient } from "npm:@supabase/supabase-js@2";

type Bar = { date: string; close: number; volume?: number };
type Bulk = { code: string; date: string; close: number; volume: number };
type Quote = { code: string; timestamp: number | string; close: number | string; previousClose: number | string; change_p: number | string; volume: number | string };

const API = "https://eodhd.com/api";
const BACKFILL = 40;
const PARALLEL = 6;
/** A Nigerian stock with no trade in this many days is treated as no longer trading. */
const STALE_DAYS = 30;

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const day = (offsetDays = 0) => new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

/** "ABC TRANSPORT PLC" → "ABC Transport". Short all-caps words (MTN, UBA, BUA) stay capitals. */
export function niceName(raw: string): string {
  const small = new Set(["of", "and", "the", "for", "in"]);
  const words = raw.replace(/\s+PLC\.?$/i, "").replace(/\s+/g, " ").trim().split(" ");
  return words
    .map((w, i) => {
      const lower = w.toLowerCase();
      if (i > 0 && small.has(lower)) return lower;
      if (w.length <= 3 && /^[A-Z&]+$/.test(w)) return w;
      return lower.replace(/(^|[-/(])([a-z])/g, (_m, p, c) => p + c.toUpperCase());
    })
    .join(" ")
    .slice(0, 80);
}

/** Is the US market open now (Monday to Friday, 9:30 to 16:00 New York time, with a little margin)? */
function usOpen(now = new Date()): boolean {
  const ny = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
  const d = ny.getDay();
  const mins = ny.getHours() * 60 + ny.getMinutes();
  return d >= 1 && d <= 5 && mins >= 9 * 60 + 25 && mins <= 16 * 60 + 20;
}

async function getJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url);
  if (!res.ok) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Runs `work` over `items`, a few at a time. */
async function pool<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(work));
}

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

Deno.serve((req) => {
  // Only the scheduled jobs (which know CRON_SECRET) may spend the plan's allowance.
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return new Response("forbidden", { status: 403 });
  const token = Deno.env.get("EODHD_API_KEY");
  if (!token) return new Response("EODHD_API_KEY is not set", { status: 503 });
  const mode = new URL(req.url).searchParams.get("mode") === "live" ? "live" : "daily";

  const job = refresh(token, mode).then((report) => console.log(JSON.stringify(report)));
  if (typeof EdgeRuntime !== "undefined") {
    EdgeRuntime.waitUntil(job);
    return new Response(JSON.stringify({ started: mode }), { status: 202, headers: { "Content-Type": "application/json" } });
  }
  // Without EdgeRuntime (a local run): wait and answer with the report.
  return job.then(() => new Response(JSON.stringify({ done: mode }), { headers: { "Content-Type": "application/json" } }));
});

async function refresh(token: string, mode: "daily" | "live"): Promise<Record<string, unknown>> {
  const key = `api_token=${token}&fmt=json`;
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const report: Record<string, unknown> = { mode };

  try {
    const { data: rows, error } = await db.from("market_stocks").select("symbol, market");
    if (error) throw new Error(error.message);
    const us = (rows ?? []).filter((r) => r.market === "US").map((r) => r.symbol as string);

    if (mode === "daily") {
      // 1. Every Nigerian Exchange stock EODHD lists (new ones are added; names already set stay).
      const list = await getJson<{ Code: string; Name: string; Currency: string; Type: string }[]>(`${API}/exchange-symbol-list/XNSA?${key}`);
      const ng = (list ?? []).filter((s) => s.Type === "Common Stock" && /^[A-Z0-9.\-]{1,14}$/.test(s.Code));
      if (ng.length) {
        await db.from("market_stocks").upsert(
          ng.map((s) => ({ symbol: `${s.Code}.XNSA`, market: "NG", name: niceName(s.Name || s.Code), currency: "NGN" })),
          { onConflict: "symbol", ignoreDuplicates: true },
        );
      }
      report.ngListed = ng.length;

      // 2. The last day's closes: one bulk request per exchange.
      const ngBulk = (await getJson<Bulk[]>(`${API}/eod-bulk-last-day/XNSA?${key}`)) ?? [];
      const usCodes = us.map((s) => s.replace(/\.US$/, "")).join(",");
      const usBulk = usCodes ? ((await getJson<Bulk[]>(`${API}/eod-bulk-last-day/US?${key}&symbols=${encodeURIComponent(usCodes)}`)) ?? []) : [];
      const bars = [
        ...ngBulk.map((b) => ({ ...b, symbol: `${b.code}.XNSA` })),
        ...usBulk.map((b) => ({ ...b, symbol: `${b.code}.US` })),
      ].filter((b) => num(b.close) !== null && /^\d{4}-\d{2}-\d{2}$/.test(b.date));
      const known = new Set((await db.from("market_stocks").select("symbol")).data?.map((r) => r.symbol as string) ?? []);
      const fresh = bars.filter((b) => known.has(b.symbol));
      if (fresh.length) {
        await db.from("market_history").upsert(fresh.map((b) => ({ symbol: b.symbol, day: b.date, close: b.close })), { onConflict: "symbol,day" });
        // Volume comes with the day's bar (the history keeps closes only).
        await pool(fresh, 20, async (b) => {
          if (num(b.volume) !== null) await db.from("market_stocks").update({ volume: Math.round(b.volume) }).eq("symbol", b.symbol);
        });
      }
      report.closes = fresh.length;

      // 3. Hide Nigerian stocks that haven't traded for weeks (delisted or suspended).
      if (ngBulk.length) {
        const since = day(-STALE_DAYS);
        await db.rpc("market_set_active", { mkt: "NG", trading: ngBulk.filter((b) => b.date >= since).map((b) => `${b.code}.XNSA`) });
      }
    } else if (usOpen()) {
      // Delayed quotes for the US stocks, 20 to a request.
      const quotes: Record<string, unknown>[] = [];
      for (let i = 0; i < us.length; i += 20) {
        const [first, ...rest] = us.slice(i, i + 20);
        const got = await getJson<Quote | Quote[]>(`${API}/real-time/${encodeURIComponent(first)}?${key}${rest.length ? `&s=${encodeURIComponent(rest.join(","))}` : ""}`);
        for (const q of Array.isArray(got) ? got : got ? [got] : []) {
          const close = num(q.close);
          const ts = num(q.timestamp);
          if (close === null || ts === null) continue;
          quotes.push({ symbol: q.code, close, prev_close: num(q.previousClose), change_pct: num(q.change_p), volume: num(q.volume), quote_at: new Date(ts * 1000).toISOString() });
        }
      }
      if (quotes.length) {
        const { data } = await db.rpc("market_apply_quotes", { quotes });
        report.quotes = data;
      }
    } else {
      report.quotes = "US market closed";
    }

    // 4. A year of history for stocks that have none yet (new stocks), a batch per run.
    const { data: missing } = await db.rpc("market_missing_history", { lim: BACKFILL });
    const from = day(-370);
    let filled = 0;
    await pool((missing ?? []) as string[], PARALLEL, async (symbol) => {
      const got = await getJson<Bar[]>(`${API}/eod/${encodeURIComponent(symbol)}?${key}&period=d&order=a&from=${from}`);
      const clean = (got ?? []).filter((r) => r && num(r.close) !== null && /^\d{4}-\d{2}-\d{2}$/.test(r.date));
      if (!clean.length) return;
      await db.from("market_history").upsert(clean.map((r) => ({ symbol, day: r.date, close: r.close })), { onConflict: "symbol,day" });
      filled++;
    });
    report.backfilled = filled;

    // 5. Closes, changes and 52-week ranges from the history (daily, or when new history arrived).
    // The live quotes stay until the next daily run replaces them with the day's close.
    if (mode === "daily" || filled) {
      if (mode === "daily") {
        await db.rpc("market_recompute");
      } else {
        // Only the newly filled stocks would change; a full recompute would undo live US quotes.
        // So during the day, new stocks get their figures at the next daily run, except their
        // price, which comes from their last stored close straight away.
        for (const symbol of (missing ?? []) as string[]) {
          const { data: h } = await db.from("market_history").select("day, close").eq("symbol", symbol).order("day", { ascending: false }).limit(2);
          if (!h?.length) continue;
          const [a, b] = h;
          await db.from("market_stocks").update({
            close: a.close,
            prev_close: b?.close ?? null,
            change_pct: b && Number(b.close) > 0 ? ((Number(a.close) - Number(b.close)) / Number(b.close)) * 100 : null,
            as_of: a.day,
            updated_at: new Date().toISOString(),
          }).eq("symbol", symbol).is("quote_at", null);
        }
      }
    }
  } catch (e) {
    report.error = String(e).slice(0, 200);
  }
  return report;
}
