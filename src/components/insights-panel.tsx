import { IconBulb, IconInfoCircle, IconSparkles, IconThumbUp } from '@tabler/icons-react-native';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { insightInput, requestInsights, type Insight } from '@/data/insights';
import { useMonth } from '@/data/month';
import { useStore } from '@/data/store';
import { useSummary } from '@/data/use-summary';
import type { CurrencyCode, MonthKey } from '@/domain/types';
import { isSupabaseConfigured } from '@/lib/supabase';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { STROKE } from './icons';
import { LinkButton } from './link-button';
import { Panel } from './panel';
import { T } from './text';

/** Insights already fetched this session, per month and currency, so revisiting Home doesn't ask again. */
const seen = new Map<string, Insight[]>();

/**
 * "Insights": 2-3 short, encouraging notes about the month, written by Claude from the month's
 * totals (data/insights.ts). Only on request (Get my insights), so each one is a choice and the
 * daily limit is rarely reached. Shown to signed-in accounts with something logged this month.
 */
export function InsightsPanel({ month, currency }: { month: MonthKey; currency: CurrencyCode }) {
  const { c } = useTheme();
  const { signedIn, categories, settings } = useStore();
  const { today } = useMonth();
  const { now, before } = useSummary(month, currency);
  const key = `${month}|${currency}`;
  const [insights, setInsights] = useState<Insight[] | null>(() => seen.get(key) ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shownKey, setShownKey] = useState(key);

  // Another month or currency: show what was fetched for it, if anything.
  if (shownKey !== key) {
    setShownKey(key);
    setInsights(seen.get(key) ?? null);
    setError(null);
  }

  if (!isSupabaseConfigured || !signedIn || now.count === 0) return null;

  const get = async () => {
    setBusy(true);
    setError(null);
    const r = await requestInsights(insightInput(now, before, today, categories, settings.mode));
    setBusy(false);
    if (r.ok) {
      seen.set(key, r.insights);
      setInsights(r.insights);
    } else setError(r.message);
  };

  const icon = (kind: Insight['kind']) =>
    kind === 'praise' ? <IconThumbUp size={20} color={c.popOnGround} strokeWidth={STROKE} /> : kind === 'heads_up' ? <IconInfoCircle size={20} color={c.accent} strokeWidth={STROKE} /> : <IconBulb size={20} color={c.accent} strokeWidth={STROKE} />;

  return (
    <Panel
      title="Insights"
      action={<IconSparkles size={20} color={c.accent} strokeWidth={STROKE} accessibilityElementsHidden importantForAccessibility="no" />}>
      <View style={{ paddingVertical: space.m, gap: space.m }} accessibilityLiveRegion="polite">
        {insights ? (
          <>
            {insights.map((i, n) => (
              <View key={n} style={{ flexDirection: 'row', gap: space.m, alignItems: 'flex-start' }}>
                <View style={{ paddingTop: 1 }}>{icon(i.kind)}</View>
                <T variant="body" style={{ flex: 1 }}>
                  {i.text}
                </T>
              </View>
            ))}
            <T variant="caption" tone="inkMute">
              Written by AI from your totals. Not financial advice.
            </T>
          </>
        ) : busy ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
            <ActivityIndicator color={c.accent} />
            <T variant="body" tone="inkSoft">
              Looking at your month…
            </T>
          </View>
        ) : (
          <>
            <T variant="body" tone="inkSoft">
              Short, friendly notes about your month, written by AI from your totals. Your notes never leave your phone.
            </T>
            {error ? (
              <T variant="sub" tone="danger" accessibilityRole="alert">
                {error}
              </T>
            ) : null}
            <LinkButton label={error ? 'Try again' : 'Get my insights'} onPress={get} />
          </>
        )}
      </View>
    </Panel>
  );
}
