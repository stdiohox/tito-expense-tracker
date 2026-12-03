import { IconCalendarEvent } from '@tabler/icons-react-native';
import * as Linking from 'expo-linking';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button } from '@/components/button';
import { STROKE } from '@/components/icons';
import { Panel } from '@/components/panel';
import { Segmented } from '@/components/segmented';
import { T } from '@/components/text';
import { useToast } from '@/components/toast';
import { BOOKING_URL, changeText, COACH, COACH_TITLE, price, removeWatch, saveWatch, ticker, useHistory, useMarket } from '@/data/market';
import { fonts, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

type Range = '1W' | '1M' | '1Y';
const DAYS: Record<Range, number> = { '1W': 7, '1M': 31, '1Y': 366 };
const W = 320;
const H = 140;

/** One stock: price, change, a chart, the 52-week range, and "talk to Oreolorun before you buy". */
export default function StockScreen() {
  const { c } = useTheme();
  const toast = useToast();
  const { symbol = '' } = useLocalSearchParams<{ symbol: string }>();
  const market = useMarket();
  const history = useHistory(symbol);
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

  const book = async () => {
    if (!BOOKING_URL) return toast({ message: `Booking with ${COACH} is coming soon.` });
    await Linking.openURL(BOOKING_URL).catch(() => toast({ message: 'The booking page couldn’t open.' }));
  };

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
            {changeText(stock.changePct)} on the last trading day
          </T>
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
        <Panel title={`${COACH}’s note`}>
          <View style={{ paddingVertical: space.m, gap: space.xs }}>
            <T variant="body">“{watch.note}”</T>
            <T variant="caption" tone="inkMute">Analysis by {COACH}, {COACH_TITLE}</T>
          </View>
        </Panel>
      ) : null}

      <Button label={`Before you buy, talk to ${COACH}`} icon={<IconCalendarEvent size={20} color={c.onButton} strokeWidth={STROKE} />} onPress={book} />

      {market.data?.isAdmin ? (
        <Panel title="Your watchlist (only you see this)">
          <View style={{ paddingVertical: space.m, gap: space.s }}>
            <TextInput
              value={note ?? watch?.note ?? ''}
              onChangeText={setNote}
              placeholder="Why you're watching it (shown to everyone)"
              placeholderTextColor={c.inkMute}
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
        Market data, not financial advice. End-of-day prices from EODHD{stock.asOf ? ` (${stock.asOf})` : ''}.
      </T>
    </ScrollView>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
