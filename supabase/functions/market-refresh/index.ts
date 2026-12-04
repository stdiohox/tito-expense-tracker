/* eslint-disable */
// @ts-nocheck: Deno code; the editor checks it as app code and reports Deno and npm: imports as errors.
// Runs on Supabase (Deno), not in the app: the app's typecheck and lint skip this folder.
//
// TET: refreshes the Invest tab's prices from EODHD, once a day (Supabase Cron).
// For each stock in market_stocks: fetch its daily closes (a year the first time, then only new
// days), store them in market_history, and update the latest price, the change, volume and the
// 52-week range. One request per stock: the free plan's 20 a day covers the ~15 followed.
//
// Secrets: EODHD_API_KEY (EODHD), CRON_SECRET (any long random string; the cron job sends it).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.

import { createClient } from "npm:@supabase/supabase-js@2";

type Row = { date: string; close: number; volume: number };

Deno.serve(async (req) => {
  // Only the scheduled job (which knows CRON_SECRET) may spend the daily allowance.
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return new Response("forbidden", { status: 403 });
  const token = Deno.env.get("EODHD_API_KEY");
  if (!token) return new Response("EODHD_API_KEY is not set", { status: 503 });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: stocks, error } = await db.from("market_stocks").select("symbol").order("symbol");
  if (error) return new Response(error.message, { status: 500 });

  const yearAgo = new Date(Date.now() - 370 * 86_400_000).toISOString().slice(0, 10);
  const report: Record<string, string> = {};

  for (const { symbol } of stocks ?? []) {
    try {
      const { data: last } = await db.from("market_history").select("day").eq("symbol", symbol).order("day", { ascending: false }).limit(1).maybeSingle();
      const from = last?.day ?? yearAgo;
      const url = `https://eodhd.com/api/eod/${encodeURIComponent(symbol)}?api_token=${token}&fmt=json&period=d&order=a&from=${from}`;
      const res = await fetch(url);
      if (!res.ok) { report[symbol] = `http ${res.status}`; continue; }
      const rows = (await res.json()) as Row[];
      if (!Array.isArray(rows)) { report[symbol] = "no data"; continue; }
      const clean = rows.filter((r) => r && typeof r.close === "number" && /^\d{4}-\d{2}-\d{2}$/.test(r.date));
      if (clean.length) {
        await db.from("market_history").upsert(clean.map((r) => ({ symbol, day: r.date, close: r.close })), { onConflict: "symbol,day" });
      }
      // Latest figures from the stored year.
      const { data: hist } = await db.from("market_history").select("day, close").eq("symbol", symbol).gte("day", yearAgo).order("day", { ascending: true });
      const h = hist ?? [];
      if (!h.length) { report[symbol] = "empty"; continue; }
      const latest = h[h.length - 1];
      const prev = h.length > 1 ? h[h.length - 2] : null;
      const closes = h.map((x) => Number(x.close));
      const lastRow = clean.length ? clean[clean.length - 1] : null;
      await db.from("market_stocks").update({
        close: latest.close,
        prev_close: prev?.close ?? null,
        change_pct: prev && Number(prev.close) > 0 ? ((Number(latest.close) - Number(prev.close)) / Number(prev.close)) * 100 : null,
        volume: lastRow && lastRow.date === latest.day ? Math.round(lastRow.volume) : undefined,
        high_52w: Math.max(...closes),
        low_52w: Math.min(...closes),
        as_of: latest.day,
        updated_at: new Date().toISOString(),
      }).eq("symbol", symbol);
      // Keep about a year and a bit of history.
      await db.from("market_history").delete().eq("symbol", symbol).lt("day", yearAgo);
      report[symbol] = `ok ${clean.length} new`;
    } catch (e) {
      report[symbol] = `error ${String(e).slice(0, 80)}`;
    }
  }
  return new Response(JSON.stringify(report), { headers: { "Content-Type": "application/json" } });
});
