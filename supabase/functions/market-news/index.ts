// Pockitly: the latest news for one stock, for its page in the Invest tab.
//
// POST { "symbol": "AAPL.US" } from the app (signed in: deploy with "Verify JWT" ON). Answers
// { items: [{ date, title, link, source }] }, newest first. EODHD is asked at most every FRESH_HOURS
// per stock; in between, the copy kept in market_news is returned. The EODHD key never leaves the
// server.
//
// Secrets: EODHD_API_KEY. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.

import { createClient } from "npm:@supabase/supabase-js@2";

type Item = { date: string; title: string; link: string; source: string };

const FRESH_HOURS = 3;
const LIMIT = 8;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

/** "https://www.reuters.com/…" → "reuters.com". */
function sourceOf(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const token = Deno.env.get("EODHD_API_KEY");
  if (!token) return json({ items: [], error: "not configured" }, 503);

  let symbol = "";
  try {
    symbol = String(((await req.json()) as { symbol?: unknown }).symbol ?? "");
  } catch {
    // An empty or malformed body is answered below.
  }
  if (!/^[A-Z0-9.\-]{1,20}$/.test(symbol)) return json({ items: [], error: "bad symbol" }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // Signed-in people only: the gateway's "Verify JWT" also lets the public key through, so the
  // caller's own sign-in is checked here before any of the plan's allowance is spent.
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: who } = jwt ? await db.auth.getUser(jwt) : { data: { user: null } };
  if (!who?.user) return json({ items: [], error: "sign in first" }, 401);
  // Only stocks the app follows (so the cache can't be filled with anything else).
  const { data: stock } = await db.from("market_stocks").select("symbol").eq("symbol", symbol).maybeSingle();
  if (!stock) return json({ items: [], error: "unknown symbol" }, 404);

  const { data: cached } = await db.from("market_news").select("items, fetched_at").eq("symbol", symbol).maybeSingle();
  const age = cached ? Date.now() - new Date(cached.fetched_at as string).getTime() : Infinity;
  if (cached && age < FRESH_HOURS * 3_600_000) return json({ items: cached.items });

  try {
    const res = await fetch(`https://eodhd.com/api/news?s=${encodeURIComponent(symbol)}&limit=${LIMIT}&api_token=${token}&fmt=json`);
    if (!res.ok) throw new Error(`http ${res.status}`);
    const raw = (await res.json()) as { date?: string; title?: string; link?: string }[];
    const items: Item[] = (Array.isArray(raw) ? raw : [])
      .filter((n) => n && typeof n.title === "string" && typeof n.link === "string" && /^https:\/\//.test(n.link))
      .slice(0, LIMIT)
      .map((n) => ({ date: String(n.date ?? ""), title: n.title!.trim().slice(0, 300), link: n.link!, source: sourceOf(n.link!) }));
    await db.from("market_news").upsert({ symbol, items, fetched_at: new Date().toISOString() }, { onConflict: "symbol" });
    return json({ items });
  } catch {
    // EODHD unreachable: an older copy is better than nothing.
    return json({ items: cached?.items ?? [] });
  }
});
