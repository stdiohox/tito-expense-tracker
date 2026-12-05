import { IconArrowUpRight, IconBook, IconChevronRight } from '@tabler/icons-react-native';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { CoachButton } from '@/components/coach-button';
import { STROKE } from '@/components/icons';
import { LinkButton } from '@/components/link-button';
import { Panel } from '@/components/panel';
import { Reveal } from '@/components/reveal';
import { ScreenHero } from '@/components/screen-hero';
import { Segmented } from '@/components/segmented';
import { StockRow } from '@/components/stock-row';
import { useTabBarClearance } from '@/components/tab-bar';
import { T } from '@/components/text';
import { useToast } from '@/components/toast';
import { freshness, movers, useMarket, type Market } from '@/data/market';
import { partnerFor, partnerLink, type Partner } from '@/domain/partners';
import { GUIDES, type Guide } from '@/lib/guides';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * Invest, in four calm parts: the market today (a few movers; every stock is one tap away on its own
 * screen), the finance coach's picks, his free guides (read inside the app), and where to start
 * investing (partner apps). Market data and education, not advice.
 */
export default function Invest() {
  const { c } = useTheme();
  const clearance = useTabBarClearance();
  const [market, setMarket] = useState<Market>('NG');
  const { data, error, loading, reload } = useMarket();
  const m = data ? movers(data.stocks, market) : null;
  const bySymbol = new Map((data?.stocks ?? []).map((s) => [s.symbol, s]));
  const watch = (data?.watchlist ?? []).filter((w) => bySymbol.get(w.symbol)?.market === market);
  const fresh = data ? freshness(data.stocks, market) : null;
  const partner = partnerFor(market);

  return (
    <ScrollView style={{ backgroundColor: c.ground }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: clearance + space.xxl }}>
      <ScreenHero title="Invest">
        <T variant="sub" tone="onBrandSoft">
          Learn, follow the market, then start small.
        </T>
        <View style={{ marginTop: space.s }}>
          <Segmented<Market>
            label="Market"
            value={market}
            onChange={setMarket}
            options={[
              { key: 'NG', label: '🇳🇬 Nigeria' },
              { key: 'US', label: '🇺🇸 US' },
            ]}
          />
        </View>
      </ScreenHero>

      <View style={{ paddingHorizontal: space.l, gap: space.l, marginTop: space.m }}>
        {/* 1. The market today: three movers each way, and every stock on its own screen. */}
        <Reveal order={1}>
          {loading && !data ? (
            <View style={{ paddingVertical: space.xl, alignItems: 'center' }}>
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
          ) : m && m.all.length ? (
            <Panel
              title="Market today"
              action={
                <LinkButton
                  role="link"
                  label="See all"
                  accessibilityHint={`Shows all ${m.all.length} stocks, with search`}
                  onPress={() => router.push({ pathname: '/stocks', params: { market } })}
                />
              }>
              <View style={{ paddingBottom: space.s }}>
                {m.gainers.length ? (
                  <T variant="caption" tone="inkMute" style={{ marginTop: space.s }}>
                    Up the most
                  </T>
                ) : null}
                {m.gainers.map((s) => (
                  <StockRow key={`g${s.symbol}`} s={s} />
                ))}
                {m.losers.length ? (
                  <T variant="caption" tone="inkMute" style={{ marginTop: space.s }}>
                    Down the most
                  </T>
                ) : null}
                {m.losers.map((s) => (
                  <StockRow key={`l${s.symbol}`} s={s} />
                ))}
                <Pressable
                  onPress={() => router.push({ pathname: '/stocks', params: { market } })}
                  accessibilityRole="link"
                  accessibilityLabel={`Search all ${m.all.length} ${market === 'NG' ? 'Nigerian' : 'US'} stocks`}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: space.xs,
                    minHeight: 44,
                    marginTop: space.s,
                    borderRadius: radius.pill,
                    backgroundColor: pressed ? c.accentTint : c.ground,
                  })}>
                  <T variant="sub" tone="accent">
                    Search all {m.all.length} stocks
                  </T>
                  <IconChevronRight size={16} color={c.accent} strokeWidth={STROKE} />
                </Pressable>
              </View>
            </Panel>
          ) : (
            <Panel>
              <View style={{ paddingVertical: space.l }}>
                <T variant="body" tone="inkSoft">
                  Prices for this market haven’t loaded yet. Check back soon.
                </T>
              </View>
            </Panel>
          )}
        </Reveal>

        {/* 2. The coach's picks for this market. */}
        {data ? (
          <Reveal order={2}>
            <Panel title="Finance coach’s picks">
              <View style={{ paddingBottom: space.s, gap: space.s }}>
                {watch.length ? (
                  watch.map((w) => {
                    const s = bySymbol.get(w.symbol)!;
                    return (
                      <View key={w.id} style={{ gap: 2 }}>
                        <StockRow s={s} />
                        {w.note ? (
                          <T variant="sub" tone="inkSoft">
                            “{w.note}”
                          </T>
                        ) : null}
                      </View>
                    );
                  })
                ) : (
                  <T variant="sub" tone="inkSoft" style={{ marginTop: space.s }}>
                    No picks for this market yet. Check back soon.
                  </T>
                )}
              </View>
            </Panel>
          </Reveal>
        ) : null}

        {/* 3. Free guides from the coach. */}
        <Reveal order={3} style={{ gap: space.s }}>
          <T variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.xs }}>
            Free guides
          </T>
          {GUIDES.map((g) => (
            <GuideCard key={g.id} guide={g} />
          ))}
        </Reveal>

        {/* 4. Where to start investing in this market. */}
        {partner ? (
          <Reveal order={4} style={{ gap: space.s }}>
            <T variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.xs }}>
              Start investing
            </T>
            <Panel>
              <PartnerRow partner={partner} />
            </Panel>
            <T variant="caption" tone="inkMute" style={{ paddingHorizontal: space.xs }}>
              {partner.name} is run by another company, and Pockitly may earn a reward when you sign up. Check it yourself before you put money in. Investments can go down as well as up.
            </T>
          </Reveal>
        ) : null}

        <CoachButton />

        <T variant="caption" tone="inkMute" style={{ paddingHorizontal: space.xs }}>
          Market data and education, not financial advice. Prices from EODHD{fresh ? `. ${fresh}` : ''}.
        </T>
      </View>
    </ScrollView>
  );
}

function GuideCard({ guide }: { guide: Guide }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/guide/[id]', params: { id: guide.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${guide.title}. Free guide by ${guide.author}, ${guide.pages.length} pages`}
      accessibilityHint="Opens the guide to read here"
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: space.m,
        padding: space.m,
        borderRadius: radius.xl,
        backgroundColor: pressed ? c.accentTint : c.surface,
        borderWidth: 1,
        borderColor: c.line,
        boxShadow: c.cardShadow,
      })}>
      <Image source={guide.cover} style={{ width: 64, height: 84, borderRadius: radius.s }} contentFit="cover" accessibilityIgnoresInvertColors />
      <View style={{ flex: 1, gap: 4, justifyContent: 'center' }}>
        <T variant="bodyStrong">{guide.title}</T>
        <T variant="sub" tone="inkSoft" numberOfLines={2}>
          {guide.blurb}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
          <IconBook size={16} color={c.accent} strokeWidth={STROKE} />
          <T variant="caption" tone="accent">
            Read free · {guide.pages.length} pages
          </T>
        </View>
      </View>
    </Pressable>
  );
}

function PartnerRow({ partner }: { partner: Partner }) {
  const { c } = useTheme();
  const toast = useToast();
  const open = async () => {
    const url = partnerLink(partner);
    if (!url) return toast({ message: `${partner.name} isn’t available right now.` });
    await Linking.openURL(url).catch(() => toast({ message: `${partner.name} couldn’t open. Try again.` }));
  };
  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={`Invest with ${partner.name}. ${partner.blurb}${partner.note ? ` ${partner.note}` : ''}`}
      accessibilityHint={`Opens ${partner.name} in your browser`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.m,
        minHeight: 64,
        paddingVertical: space.m,
        opacity: pressed ? 0.7 : 1,
      })}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.accentTint, alignItems: 'center', justifyContent: 'center' }}>
        <T variant="bodyStrong" tone="accent">
          {partner.name[0]}
        </T>
      </View>
      <View style={{ flex: 1 }}>
        <T variant="bodyStrong">{partner.name}</T>
        <T variant="sub" tone="inkSoft">
          {partner.blurb}
        </T>
        {partner.note ? (
          <T variant="caption" tone="inkMute" style={{ marginTop: 2 }}>
            {partner.note}
          </T>
        ) : null}
      </View>
      <IconArrowUpRight size={20} color={c.inkMute} strokeWidth={STROKE} />
    </Pressable>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
