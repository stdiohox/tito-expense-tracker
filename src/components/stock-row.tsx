import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { T } from '@/components/text';
import { changeText, price, ticker, type Stock } from '@/data/market';
import { space } from '@/theme/tokens';

/** One stock: name and ticker, price and today's change. Opens the stock's page. */
export function StockRow({ s }: { s: Stock }) {
  return (
    <Pressable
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
}
