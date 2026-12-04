import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button } from '@/components/button';
import { CoachButton } from '@/components/coach-button';
import { Panel } from '@/components/panel';
import { Segmented } from '@/components/segmented';
import { T } from '@/components/text';
import { useToast } from '@/components/toast';
import { changeText, price, priceTime, removeWatch, saveWatch, ticker, useHistory, useMarket, useNews, type NewsItem } from '@/data/market';
import { fonts, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

type Range = '1W' | '1M' | '1Y';
const DAYS: Record<Range, number> = { '1W': 7, '1M': 31, '1Y': 366 };
const W = 320;
const H = 140;

/** One stock: price, change, a chart, the 52-week range, and "speak to a finance coach before you buy". */
export default function StockScreen() {
  const { c, scheme } = useTheme();
  const toast = useToast();
  const { symbol = '' } = useLocalSearchParams<{ symbol: string }>();
  const market = useMarket();
  const history = useHistory(symbol);
  const news = useNews(symbol);
  const [range, setRange] = useState<Range>('1M');
  const stock = market.data?.stocks.find((s) => s.symbol === symbol);
  const watch = market.data?.watchlist.find((w) => w.symbol === symbol);
  const [note, setNote] = useState<string | null>(null);

  const points = useMemo(() => {
    const all = history.data ?? [];
    if (!all.length) return all;
    // Counted back from the latest close (markets are shut at weekends and on holidays).
    const last = new Date(`${all[all.length - 1].day}T00:00:00Z`).getTime();
    const since = new Date(last - DAYS[range] * 86_400_000).toISOString().slice(0, 10);
    return all.filter((p) => p.day >= since);
  }, [history.data, range]);

  const path = useMemo(() => {
    if (points.length < 2) return '';
    const vals = points.map((p) => p.close);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const span = hi - lo || 1;
    return points.map((p, i) => `${i ? 'L' : 'M'}${((i / (points.length - 1)) * W).toFixed(1)},${(H - 8 - ((p.close - lo) / span) * (H - 16)).toFixed(1)}`).join(' ');
  }, [points]);
  const up = points.length > 1 && points[points.length - 1].close >= points[0].close;

  if (!stock) {
    return (
      <View style={{ flex: 1, backgroundColor: c.ground, alignItems: 'center', justifyContent: 'center' }}>
        {market.loading ? <ActivityIndicator color={c.accent} /> : <T variant="body" tone="inkSoft">This stock isn’t available.</T>}
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: c.ground }} contentContainerStyle={{ padding: space.l, gap: space.m, paddingBottom: space.huge }}>
      <Stack.Screen options={{ title: stock.name }} />
      <Panel>
        <View style={{ paddingVertical: space.l, gap: space.xs }}>
          <T variant="caption" tone="inkMute">
            {ticker(stock.symbol)} · {stock.market === 'NG' ? 'Nigerian Exchange' : 'US'}
          </T>
          <T variant="largeTitle" accessibilityRole="header">
            {stock.name}
          </T>
          <T variant="total" numeric>
            {price(stock.close, stock.currency)}
          </T>
          <T variant="bodyStrong" tone={stock.changePct !== null && stock.changePct < 0 ? 'burgundy' : 'positive'} numeric>
            {changeText(stock.changePct)} {stock.quoteAt ? 'today' : 'on the last trading day'}
          </T>
          {priceTime(stock) ? (
            <T variant="caption" tone="inkMute">
              {priceTime(stock)}
            </T>
          ) : null}
        </View>
      </Panel>

      <Panel title="Price">
        <View style={{ paddingVertical: space.m, gap: space.m }}>
          <Segmented<Range> label="Chart range" value={range} onChange={setRange} options={[{ key: '1W', label: '1 week' }, { key: '1M', label: '1 month' }, { key: '1Y', label: '1 year' }]} />
          {history.loading && !history.data ? (
            <ActivityIndicator color={c.accent} />
          ) : path ? (
            <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" accessibilityLabel={`${stock.name} price over ${range}`}>
              <Path d={path} stroke={up ? c.accent : c.burgundy} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            </Svg>
          ) : (
            <T variant="sub" tone="inkSoft">Not enough price history yet.</T>
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T variant="sub" tone="inkSoft" numeric>
              52-week low {price(stock.low52w, stock.currency)}
            </T>
            <T variant="sub" tone="inkSoft" numeric>
              High {price(stock.high52w, stock.currency)}
            </T>
          </View>
        </View>
      </Panel>

      {watch?.note ? (
        <Panel title="Finance coach’s note">
          <View style={{ paddingVertical: space.m, gap: space.xs }}>
            <T variant="body">“{watch.note}”</T>
            <T variant="caption" tone="inkMute">Analysis by a Finance Coach</T>
          </View>
        </Panel>
      ) : null}

      <Panel title="Latest news">
        <View style={{ paddingVertical: space.s }}>
          {news.loading && !news.data ? (
            <ActivityIndicator color={c.accent} style={{ marginVertical: space.m }} />
          ) : news.error && !news.data ? (
            <T variant="sub" tone="inkSoft" style={{ marginVertical: space.m }}>
              The news couldn’t load. Check your connection and try again later.
            </T>
          ) : news.data?.length ? (
            news.data.map((item) => <NewsRow key={item.link} item={item} />)
          ) : (
            <T variant="sub" tone="inkSoft" style={{ marginVertical: space.m }}>
              No recent news for {stock.name}.
            </T>
          )}
        </View>
      </Panel>

      <CoachButton />

      {market.data?.isAdmin ? (
        <Panel title="Your watchlist (only you see this)">
          <View style={{ paddingVertical: space.m, gap: space.s }}>
            <TextInput
              value={note ?? watch?.note ?? ''}
              onChangeText={setNote}
              placeholder="Why you're watching it (shown to everyone)"
              placeholderTextColor={c.inkMute}
              key={`ph-${scheme}`}
              maxLength={280}
              multiline
              accessibilityLabel="Watchlist note"
              style={{ minHeight: 72, borderRadius: radius.m, borderWidth: 1, borderColor: c.fieldBorder, padding: space.m, fontFamily: fonts.regular, fontSize: 16, color: c.ink, backgroundColor: c.surface }}
            />
            <Button
              label={watch ? 'Update watchlist note' : 'Add to watchlist'}
              onPress={async () => {
                const ok = await saveWatch(symbol, note ?? watch?.note ?? '');
                toast({ message: ok ? 'Watchlist updated' : 'That couldn’t be saved. Try again.', success: ok });
                if (ok) market.reload();
              }}
            />
            {watch ? (
              <Button
                label="Remove from watchlist"
                variant="plain"
                onPress={async () => {
                  const ok = await removeWatch(symbol);
                  toast({ message: ok ? 'Removed from the watchlist' : 'That couldn’t be saved. Try again.', success: ok });
                  if (ok) market.reload();
                }}
              />
            ) : null}
          </View>
        </Panel>
      ) : null}

      <T variant="caption" tone="inkMute">
        Market data, not financial advice. Prices and news from EODHD; news is written by the publishers named.
      </T>
    </ScrollView>
  );
}

/** "3 Dec" from a news date ("2026-12-03T14:38:00+00:00"). */
function newsDay(date: string): string {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** One headline: opens the article in the browser. */
function NewsRow({ item }: { item: NewsItem }) {
  const meta = [item.source, newsDay(item.date)].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={() => Linking.openURL(item.link).catch(() => {})}
      accessibilityRole="link"
      accessibilityLabel={`${item.title}. ${meta}`}
      accessibilityHint="Opens the article in your browser"
      style={({ pressed }) => ({ paddingVertical: space.s, minHeight: 48, gap: 2, opacity: pressed ? 0.7 : 1 })}>
      <T variant="bodyStrong" numberOfLines={3}>
        {item.title}
      </T>
      {meta ? (
        <T variant="caption" tone="inkMute">
          {meta}
        </T>
      ) : null}
    </Pressable>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
