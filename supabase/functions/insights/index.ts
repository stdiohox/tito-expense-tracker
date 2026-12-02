/* eslint-disable */
// Runs on Supabase (Deno), not in the app: the app's typecheck and lint skip this folder.
// TET: AI spending insights (Supabase Edge Function, Deno).
//
// The app sends this month's spending summary (category names and totals, last month's, budgets;
// never notes, names or emails). This function checks the caller is signed in, counts one use
// against the daily limit (claim_insight, migration 0004), asks Claude for 2-3 short, encouraging
// insights as JSON, and returns them. The Anthropic key lives only in this function's secrets
// (ANTHROPIC_API_KEY), never in the app.
//
// Deploy: Supabase Dashboard > Edge Functions > Deploy a new function > name "insights" > paste this
// file. Secrets: ANTHROPIC_API_KEY (required); INSIGHTS_MODEL and INSIGHTS_PER_DAY (optional).

import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

// Claude Opus 5.5 by default. For lower cost, set the INSIGHTS_MODEL secret to "claude-haiku-5-5".
const MODEL = Deno.env.get("INSIGHTS_MODEL") ?? "claude-opus-5-5";
const PER_DAY = Number(Deno.env.get("INSIGHTS_PER_DAY") ?? "5") || 5;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

type Line = { name: string; total: number; lastMonth?: number; budget?: number | null };
type Input = {
  monthName: string;
  currencySymbol: string;
  currencyName: string;
  dayOfMonth: number;
  daysInMonth: number;
  total: number;
  lastMonthTotal: number;
  lastMonthByThisDay?: number | null;
  goal?: string;
  categories: Line[];
};

/** Validates and trims what the app sent, so nothing odd or oversized reaches the prompt. */
function readInput(body: unknown): Input | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : null);
  const total = num(b.total);
  const lastMonthTotal = num(b.lastMonthTotal);
  const dayOfMonth = num(b.dayOfMonth);
  const daysInMonth = num(b.daysInMonth);
  const monthName = str(b.monthName, 20);
  const currencySymbol = str(b.currencySymbol, 6);
  const currencyName = str(b.currencyName, 40);
  if (total === null || lastMonthTotal === null || dayOfMonth === null || daysInMonth === null || !monthName || !currencySymbol || !currencyName) return null;
  if (!Array.isArray(b.categories)) return null;
  const categories: Line[] = b.categories.slice(0, 30).flatMap((c: unknown) => {
    if (!c || typeof c !== "object") return [];
    const r = c as Record<string, unknown>;
    const name = str(r.name, 40);
    const t = num(r.total);
    if (!name || t === null) return [];
    return [{ name, total: t, lastMonth: num(r.lastMonth) ?? undefined, budget: num(r.budget) }];
  });
  return {
    monthName, currencySymbol, currencyName, dayOfMonth, daysInMonth, total, lastMonthTotal, categories,
    lastMonthByThisDay: num(b.lastMonthByThisDay),
    goal: str(b.goal, 20) ?? undefined,
  };
}

const SYSTEM = `You write short spending insights for TET, a calm expense tracker used mostly in Nigeria and across Africa.

Write 2 or 3 insights from the month's numbers you are given. Each insight:
- is one or two short sentences, at most 140 characters, in plain, friendly English;
- is specific: name the category and use the real amounts with the currency symbol given;
- is encouraging and never judgemental: notice what went well first; a heads-up is calm and practical, never alarming;
- never gives investment, loan, tax or legal advice, and never recommends a product, shop, bank or app;
- never invents numbers: use only the figures given. Amounts are already in normal money (not cents or kobo).

Kinds: "praise" (something went down or stayed on budget), "heads_up" (something is running ahead of last month or its budget), "tip" (one small, practical idea for the rest of the month). If the month has little data, say so kindly and give one tip.`;

const SCHEMA = {
  type: "object",
  properties: {
    insights: {
      type: "array",
      items: {
        type: "object",
        properties: {
          kind: { type: "string", enum: ["praise", "heads_up", "tip"] },
          text: { type: "string" },
        },
        required: ["kind", "text"],
        additionalProperties: false,
      },
    },
  },
  required: ["insights"],
  additionalProperties: false,
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  // 1. Signed in? The caller's token is checked by Supabase Auth.
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json(401, { error: "not_signed_in" });
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: who } = await supabase.auth.getUser();
  if (!who.user) return json(401, { error: "not_signed_in" });

  // 2. What to look at.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "bad_input" });
  }
  const input = readInput(body);
  if (!input) return json(400, { error: "bad_input" });

  // 3. Within today's allowance? (Counts one use.)
  const { data: allowed, error: claimError } = await supabase.rpc("claim_insight", { max_per_day: PER_DAY });
  if (claimError) return json(500, { error: "server" });
  if (!allowed) return json(429, { error: "daily_limit", perDay: PER_DAY });

  // 4. Ask Claude.
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json(503, { error: "not_configured" });
  const client = new Anthropic({ apiKey });
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      // Short tips don't need deep reasoning: low effort keeps them quick and inexpensive.
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      // If the model ever declines, the API retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content: `This month's spending, as JSON:\n${JSON.stringify(input)}` }],
    });
    if (response.stop_reason === "refusal") return json(502, { error: "declined" });
    const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const parsed = JSON.parse(text) as { insights: { kind: string; text: string }[] };
    const insights = parsed.insights
      .filter((i) => ["praise", "heads_up", "tip"].includes(i.kind) && typeof i.text === "string" && i.text.trim())
      .slice(0, 3)
      .map((i) => ({ kind: i.kind, text: i.text.trim().slice(0, 200) }));
    return json(200, { insights });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(429, { error: "busy" });
    if (e instanceof Anthropic.AuthenticationError) return json(503, { error: "not_configured" });
    if (e instanceof Anthropic.APIError) return json(502, { error: "upstream" });
    return json(500, { error: "server" });
  }
});
