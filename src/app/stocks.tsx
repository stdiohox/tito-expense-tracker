import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field } from '@/components/field';
import { Segmented } from '@/components/segmented';
import { StockRow } from '@/components/stock-row';
import { T } from '@/components/text';
import { freshness, searchStocks, useMarket, type Market } from '@/data/market';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * All stocks: every followed stock of one market, searchable by name or ticker. Opened from
 * Invest > Market today > "See all stocks". A list, so hundreds of rows scroll smoothly.
 */
export default function Stocks() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ market?: string }>();
  const [market, setMarket] = useState<Market>(params.market === 'US' ? 'US' : 'NG');
  const [query, setQuery] = useState('');
  const { data, error, loading } = useMarket();
  const found = data ? searchStocks(data.stocks, market, query) : [];
  const fresh = data ? freshness(data.stocks, market) : null;

  const header = (
    <View style={{ gap: space.m, paddingTop: space.m, paddingBottom: space.s }}>
      <Segmented<Market>
        label="Market"
        value={market}
        onChange={(m) => {
          setMarket(m);
          setQuery('');
        }}
        options={[
          { key: 'NG', label: '🇳🇬 Nigeria' },
          { key: 'US', label: '🇺🇸 US' },
        ]}
      />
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
      {data ? (
        <T variant="caption" tone="inkMute" accessibilityLiveRegion="polite">
          {query.trim() ? `${found.length} ${found.length === 1 ? 'match' : 'matches'}` : `${found.length} stocks`}
          {fresh ? ` · ${fresh}` : ''}
        </T>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.ground }}>
      <FlatList
        data={found}
        keyExtractor={(s) => s.symbol}
        renderItem={({ item }) => <StockRow s={item} />}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: space.l, paddingBottom: insets.bottom + space.xl }}
        ListEmptyComponent={
          loading && !data ? (
            <ActivityIndicator color={c.accent} style={{ marginTop: space.xl }} />
          ) : (
            <T variant="sub" tone="inkSoft" style={{ marginTop: space.m }}>
              {error ?? (query.trim() ? `No stock matches “${query.trim()}”.` : 'Prices for this market haven’t loaded yet.')}
            </T>
          )
        }
      />
    </View>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
