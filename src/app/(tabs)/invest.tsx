import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { CoachButton } from '@/components/coach-button';
import { Field } from '@/components/field';
import { LinkButton } from '@/components/link-button';
import { Panel } from '@/components/panel';
import { Reveal } from '@/components/reveal';
import { ScreenHero } from '@/components/screen-hero';
import { Segmented } from '@/components/segmented';
import { useTabBarClearance } from '@/components/tab-bar';
import { T } from '@/components/text';
import { changeText, freshness, movers, price, searchStocks, ticker, useMarket, type Market, type Stock } from '@/data/market';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** How many stocks "All stocks" lists before "Show all". */
const FIRST = 20;

/**
 * Invest: a finance coach's watchlist, then the market today (gainers, losers, most traded) and every
 * followed stock (searchable), for Nigeria or the US. Market data, not advice; each stock links to his website to book a
 * conversation with a finance coach before buying.
 */
export default function Invest() {
  const { c } = useTheme();
  const clearance = useTabBarClearance();
  const [market, setMarket] = useState<Market>('NG');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const { data, error, loading, reload } = useMarket();
  const m = data ? movers(data.stocks, market) : null;
  const bySymbol = new Map((data?.stocks ?? []).map((s) => [s.symbol, s]));
  const watch = (data?.watchlist ?? []).filter((w) => bySymbol.get(w.symbol)?.market === market);
  const fresh = data ? freshness(data.stocks, market) : null;
  const found = data ? searchStocks(data.stocks, market, query) : [];
  const searching = query.trim().length > 0;
  const shown = searching || showAll ? found : found.slice(0, FIRST);
  const changeMarket = (next: Market) => {
    setMarket(next);
    setQuery('');
    setShowAll(false);
  };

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
          Stocks to learn about, and a finance coach’s picks.
        </T>
        <View style={{ marginTop: space.s }}>
          <Segmented<Market> label="Market" value={market} onChange={changeMarket} options={[{ key: 'NG', label: '🇳🇬 Nigeria' }, { key: 'US', label: '🇺🇸 US' }]} />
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
              <Panel title="Finance coach’s watchlist">
                <View style={{ paddingVertical: space.s, gap: space.m }}>
                  <T variant="caption" tone="inkMute">
                    Analysis by a Finance Coach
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
                    Prices for this market haven’t loaded yet. Check back soon.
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
                  <Panel title={`All stocks (${m.all.length})`}>
                    <View style={{ paddingTop: space.s, paddingBottom: space.s }}>
                      <Field
                        label="Search by name or ticker"
                        value={query}
                        onChangeText={setQuery}
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="search"
                        clearButtonMode="while-editing"
                        placeholder={market === 'NG' ? 'For example Dangote or MTNN' : 'For example Apple or NVDA'}
                      />
                      {searching && !found.length ? (
                        <T variant="sub" tone="inkSoft" style={{ marginTop: space.m }} accessibilityLiveRegion="polite">
                          No stock matches “{query.trim()}”.
                        </T>
                      ) : null}
                      {shown.map((s) => row(s, s.symbol))}
                      {!searching && !showAll && found.length > FIRST ? (
                        <LinkButton label={`Show all ${found.length} stocks`} onPress={() => setShowAll(true)} />
                      ) : null}
                    </View>
                  </Panel>
                </Reveal>
              </>
            )}
            <T variant="caption" tone="inkMute" style={{ paddingHorizontal: space.xs }}>
              Market data, not financial advice. Prices from EODHD{fresh ? `. ${fresh}` : ''}. Speak to a finance coach before you buy.
            </T>
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
