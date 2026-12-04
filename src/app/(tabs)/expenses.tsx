import { IconSearch, IconX } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { FlashList } from '@shopify/flash-list';
import { AccessibilityInfo, Platform, Pressable, TextInput, View } from 'react-native';

import { CurrencyToggle } from '@/components/currency-toggle';
import { IconDisc } from '@/components/icon-disc';
import { STROKE } from '@/components/icons';
import { MonthSwitcher } from '@/components/month-switcher';
import { Panel } from '@/components/panel';
import { Row } from '@/components/row';
import { Reveal } from '@/components/reveal';
import { ScreenHero } from '@/components/screen-hero';
import { useTabBarClearance } from '@/components/tab-bar';
import { T } from '@/components/text';
import { CountUpMoney } from '@/components/use-count-up';
import { useFocusBorder } from '@/components/use-focus-border';
import { useCurrencyView } from '@/data/currency-view';
import { useMonthExpenses } from '@/data/expenses';
import { useMonth } from '@/data/month';
import { useStore } from '@/data/store';
import { useSummary } from '@/data/use-summary';
import { dayLabel, dayOfMonth, monthName } from '@/domain/dates';
import { formatMoney } from '@/domain/money';
import type { Category, DayKey, Expense } from '@/domain/types';
import { TARGET, fonts, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export default function Expenses() {
  const { c, scheme } = useTheme();
  const clearance = useTabBarClearance();
  const { month, isCurrent, today } = useMonth();
  const { categories } = useStore();
  const { view } = useCurrencyView();
  const monthRows = useMonthExpenses(month, view);
  const { now } = useSummary(month, view);
  const [query, setQuery] = useState('');
  const searchFocus = useFocusBorder();
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);
  const q = useDeferredValue(query.trim().toLowerCase());
  const catById = useMemo(() => new Map(categories.map((k) => [k.id, k])), [categories]);
  // Days so far: a month in progress is averaged over the days it has had, not its full length.
  const days = isCurrent ? dayOfMonth(today) : now.cumulative.length;

  const { sections, matches } = useMemo(() => {
    const byDay = new Map<DayKey, Expense[]>();
    let matches = 0;
    // One currency at a time (the toggle switches; nothing is converted), newest first, from SQLite.
    for (const e of monthRows) {
      if (q) {
        const cat = catById.get(e.categoryId)?.name ?? '';
        if (!e.note.toLowerCase().includes(q) && !cat.toLowerCase().includes(q)) continue;
      }
      matches += 1;
      const list = byDay.get(e.day);
      if (list) list.push(e);
      else byDay.set(e.day, [e]);
    }
    const sections = [...byDay]
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .map(([day, data]) => {
        return {
          day,
          total: formatMoney(data.reduce((s, e) => s + e.amount, 0), view),
          data,
        };
      });
    return { sections, matches };
  }, [monthRows, catById, q, view]);

  // Tell screen-reader users how many results a search returned (debounced by the deferred value).
  useEffect(() => {
    if (!q || Platform.OS === 'web') return;
    const t = setTimeout(() => AccessibilityInfo.announceForAccessibility(`${matches} ${matches === 1 ? 'result' : 'results'}`), 600);
    return () => clearTimeout(t);
  }, [q, matches]);

  return (
    <View style={{ flex: 1, backgroundColor: c.ground }}>
      {/* A virtualised list of days: smooth with thousands of expenses. The hero, currency toggle,
          search and empty state are its header (an element, so the search keeps focus). */}
      <FlashList
        data={sections}
        keyExtractor={(section) => section.day}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: clearance + space.l }}
        ListHeaderComponent={
          <View>
        <ScreenHero title="Expenses">
          <MonthSwitcher onBrand />
          <T
            variant="total"
            tone="onBrand"
            numeric
            adjustsFontSizeToFit
            numberOfLines={1}
            minimumFontScale={0.6}
            accessibilityLabel={`${formatMoney(now.total, view)} spent in ${monthName(month)}`}>
            <CountUpMoney value={now.total} currency={view} />
          </T>
          <T variant="sub" tone="onBrandSoft" numeric>
            {now.count} {now.count === 1 ? 'payment' : 'payments'} · about {formatMoney(Math.round(now.total / days), view, { compact: true })} a day
          </T>
        </ScreenHero>

        <View style={{ paddingHorizontal: space.l, gap: space.m, marginTop: space.m }}>

        <Reveal order={1} style={{ gap: space.m }}>
        <CurrencyToggle />
        <Pressable
          onPress={() => searchRef.current?.focus()}
          accessible={false}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.s,
            minHeight: 48,
            backgroundColor: c.surface,
            borderRadius: radius.xl,
            ...searchFocus.border,
            paddingLeft: space.l - searchFocus.inset,
          }}>
          {/* The input is exactly one line tall (no fixed height, no padding, no Android font
              padding), and the row centres it and the icon, so no platform centres text inside a
              taller box its own way (iOS and the web differ there). The whole row focuses the input
              and keeps the bar 48px tall. The magnifier's lens sits above the middle of its box (the
              handle hangs below), so the icon drops 2px to put the lens on the text's centre line. */}
          <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center', transform: [{ translateY: 2 }] }}>
            <IconSearch size={20} color={c.inkMute} strokeWidth={STROKE} />
          </View>
          <TextInput
            ref={searchRef}
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${monthName(month)}`}
            placeholderTextColor={c.inkMute}
            key={`ph-${scheme}`}
            accessibilityLabel={`Search ${monthName(month)} by note or category`}
            returnKeyType="search"
            {...searchFocus.focusProps}
            maxFontSizeMultiplier={2}
            style={{ flex: 1, minWidth: 0, paddingVertical: 0, paddingTop: 0, paddingBottom: 0, includeFontPadding: false, fontFamily: fonts.regular, fontSize: 16, color: c.ink }}
          />
          {query ? (
            <Pressable
              onPress={() => setQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={{ width: TARGET, height: TARGET, alignItems: 'center', justifyContent: 'center' }}>
              <IconX size={18} color={c.inkMute} strokeWidth={STROKE} />
            </Pressable>
          ) : null}
        </Pressable>
        </Reveal>

          {sections.length === 0 ? (
          <Reveal order={2}>
          <Panel>
            <View style={{ paddingVertical: space.l, gap: space.s }} accessibilityLiveRegion="polite">
              <T variant="title">{query ? 'No matches' : `No expenses in ${monthName(month)}`}</T>
              <T variant="body" tone="inkSoft">
                {query
                  ? `Nothing in ${monthName(month)} matches “${query}”. Try a category name or a word from the note.`
                  : 'Expenses you add show up here, grouped by day.'}
              </T>
            </View>
          </Panel>
          </Reveal>
          ) : null}
        </View>
          </View>
        }
        renderItem={({ item: section, index: si }) => <DaySection section={section} order={si + 2} catById={catById} />}
      />
    </View>
  );
}

type Section = { day: DayKey; total: string; data: Expense[] };

/**
 * One day's panel. Memoised, so typing in search or a re-render of the screen doesn't redraw days
 * whose expenses haven't changed (sections and catById keep their identity until data changes).
 */
const DaySection = memo(function DaySection({ section, order, catById }: { section: Section; order: number; catById: Map<string, Category> }) {
  return (
    <View style={{ paddingHorizontal: space.l, marginTop: space.m }}>
      <Reveal key={section.day} order={order}>
      <Panel>
        <View
          accessibilityRole="header"
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: space.m, gap: space.m }}>
          <T variant="headline">{dayLabel(section.day)}</T>
          <T variant="sub" tone="inkSoft" numeric>
            {section.total}
          </T>
        </View>
        {section.data.map((item, index) => {
          const cat = catById.get(item.categoryId);
          return (
            <Row
              key={item.id}
              leading={cat ? <IconDisc icon={cat.icon} size={36} /> : undefined}
              title={item.note || cat?.name || 'Expense'}
              subtitle={item.note ? (cat?.name ?? 'Other') : undefined}
              trailing={formatMoney(item.amount, item.currency)}
              onPress={() => router.push({ pathname: '/expense/[id]', params: { id: item.id } })}
              accessibilityHint="Opens this expense to edit or delete"
              divider={index < section.data.length - 1}
            />
          );
        })}
      </Panel>
      </Reveal>
    </View>
  );
});

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
