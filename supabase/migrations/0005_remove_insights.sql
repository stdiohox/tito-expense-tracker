-- TET: AI insights were dropped (the app is free and won't pay for an AI service for now).
-- Removes what 0004 added. Run once in Supabase: SQL Editor > New query > paste > Run.
-- Safe to run even if 0004 never ran.

drop function if exists public.claim_insight(integer);
drop table if exists public.insight_usage;
