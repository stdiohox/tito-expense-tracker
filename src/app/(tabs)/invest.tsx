import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { CoachButton } from '@/components/coach-button';
import { LinkButton } from '@/components/link-button';
import { Panel } from '@/components/panel';
import { Reveal } from '@/components/reveal';
import { ScreenHero } from '@/components/screen-hero';
import { Segmented } from '@/components/segmented';
import { useTabBarClearance } from '@/components/tab-bar';
import { T } from '@/components/text';
import { changeText, COACH, COACH_TITLE, movers, price, ticker, useMarket, type Market, type Stock } from '@/data/market';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * Invest: Oreolorun's watchlist, then the market today (gainers, losers, most traded) and every
 * followed stock, for Nigeria or the US. Market data, not advice; each stock links to his website to book a
 * conversation with Oreolorun before buying.
 */
export default function Invest() {
  const { c } = useTheme();
  const clearance = useTabBarClearance();
  const [market, setMarket] = useState<Market>('NG');
  const { data, error, loading, reload } = useMarket();
  const m = data ? movers(data.stocks, market) : null;
  const bySymbol = new Map((data?.stocks ?? []).map((s) => [s.symbol, s]));
  const watch = (data?.watchlist ?? []).filter((w) => bySymbol.get(w.symbol)?.market === market);
  const asOf = m?.all.find((s) => s.asOf)?.asOf;

  const row = (s: Stock, key: string) => (
    <Pressable
      key={key}
      onPress={() => router.push({ pathname: '/stock/[symbol]', params: { symbol: s.symbol } })}
      accessibilityRole="button"
      accessibilityLabel={`${s.name}, ${price(s.close, s.currency)}, ${changeText(s.changePct)} today`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.m, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flex: 1 }}>
        <T variant="bodyStrong" numberOfLines={1}>
          {s.name}
        </T>
        <T variant="caption" tone="inkMute">
          {ticker(s.symbol)}
        </T>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <T variant="bodyStrong" numeric>
          {price(s.close, s.currency)}
        </T>
        <T variant="caption" tone={s.changePct !== null && s.changePct < 0 ? 'burgundy' : 'positive'} numeric>
          {changeText(s.changePct)}
        </T>
      </View>
    </Pressable>
  );

  return (
    <ScrollView style={{ backgroundColor: c.ground }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: clearance + space.xxl }}>
      <ScreenHero title="Invest">
        <T variant="sub" tone="onBrandSoft">
          Stocks to learn about, and {COACH}’s picks.
        </T>
        <View style={{ marginTop: space.s }}>
          <Segmented<Market> label="Market" value={market} onChange={setMarket} options={[{ key: 'NG', label: '🇳🇬 Nigeria' }, { key: 'US', label: '🇺🇸 US' }]} />
        </View>
      </ScreenHero>

      <View style={{ paddingHorizontal: space.l, gap: space.m, marginTop: space.m }}>
        {loading && !data ? (
          <View style={{ paddingVertical: space.xxl, alignItems: 'center' }}>
            <ActivityIndicator color={c.accent} />
          </View>
        ) : error && !data ? (
          <Panel>
            <View style={{ paddingVertical: space.l, gap: space.s }}>
              <T variant="body" tone="inkSoft">
                {error}
              </T>
              <LinkButton label="Try again" onPress={reload} />
            </View>
          </Panel>
        ) : m ? (
          <>
            <Reveal order={1}>
              <Panel title={`${COACH}’s watchlist`}>
                <View style={{ paddingVertical: space.s, gap: space.m }}>
                  <T variant="caption" tone="inkMute">
                    Analysis by {COACH}, {COACH_TITLE}
                  </T>
                  {watch.length ? (
                    watch.map((w) => {
                      const s = bySymbol.get(w.symbol)!;
                      return (
                        <View key={w.id} style={{ gap: 4 }}>
                          {row(s, w.id)}
                          {w.note ? (
                            <T variant="sub" tone="inkSoft">
                              “{w.note}”
                            </T>
                          ) : null}
                        </View>
                      );
                    })
                  ) : (
                    <T variant="sub" tone="inkSoft">
                      No picks here yet. Check back soon.
                    </T>
                  )}
                </View>
              </Panel>
            </Reveal>

            <CoachButton />

            {m.all.length === 0 ? (
              <Panel>
                <View style={{ paddingVertical: space.l }}>
                  <T variant="body" tone="inkSoft">
                    Prices for this market haven’t loaded yet. They update once a day.
                  </T>
                </View>
              </Panel>
            ) : (
              <>
                <Reveal order={2}>
                  <Panel title="Market today">
                    <View style={{ paddingBottom: space.s }}>
                      {m.gainers.length ? <T variant="caption" tone="inkMute" style={{ marginTop: space.s }}>Biggest gainers</T> : null}
                      {m.gainers.map((s) => row(s, `g${s.symbol}`))}
                      {m.losers.length ? <T variant="caption" tone="inkMute" style={{ marginTop: space.s }}>Biggest fallers</T> : null}
                      {m.losers.map((s) => row(s, `l${s.symbol}`))}
                      {m.active.length ? <T variant="caption" tone="inkMute" style={{ marginTop: space.s }}>Most traded</T> : null}
                      {m.active.map((s) => row(s, `a${s.symbol}`))}
                    </View>
                  </Panel>
                </Reveal>
                <Reveal order={3}>
                  <Panel title="All stocks">
                    <View style={{ paddingBottom: space.s }}>{m.all.map((s) => row(s, s.symbol))}</View>
                  </Panel>
                </Reveal>
              </>
            )}
            <T variant="caption" tone="inkMute" style={{ paddingHorizontal: space.xs }}>
              Market data, not financial advice. Prices from EODHD, end of day{asOf ? ` (${asOf})` : ''}. Speak to a finance coach before you buy.
            </T>
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
