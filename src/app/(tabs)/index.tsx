import { IconChevronRight } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { Avatar } from '@/components/avatar';
import { BudgetBar } from '@/components/budget-bar';
import { IconDisc } from '@/components/icon-disc';
import { STROKE } from '@/components/icons';
import { LinkButton } from '@/components/link-button';
import { MonthSwitcher } from '@/components/month-switcher';
import { PaceChart } from '@/components/pace-chart';
import { Panel } from '@/components/panel';
import { Row } from '@/components/row';
import { PartUnavailable, SafePart } from '@/components/route-error';
import { ScreenHero } from '@/components/screen-hero';
import { WrapCard } from '@/components/wrap-card';
import { useTabBarClearance } from '@/components/tab-bar';
import { Reveal } from '@/components/reveal';
import { T } from '@/components/text';
import { CountUpMoney } from '@/components/use-count-up';
import { useBudgets } from '@/data/budgets';
import { useMonth } from '@/data/month';
import { useCurrencyView } from '@/data/currency-view';
import { chosenCurrencies, useStore } from '@/data/store';
import { useRecentExpenses } from '@/data/expenses';
import { useMonthSummaries, useSummary } from '@/data/use-summary';
import { budgetPace } from '@/domain/budget-pace';
import { addMonths, daysInMonth, dayOfMonth, monthName, shortDay, shortMonth } from '@/domain/dates';
import { currencyInfo, formatMoney } from '@/domain/money';
import { compareWords, pace } from '@/domain/summary';
import type { CurrencyCode } from '@/domain/types';
import { light, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * Home: the month at a glance, kept calm on purpose. The hero holds what was spent this month, the
 * pace against last month and any other currency; below it, one budget line (the detail is in
 * Insights), the latest five expenses and, in December only, Year Wrapped. Settings opens from the
 * avatar; adding an expense is the + in the dock.
 */
export default function Home() {
  const { c } = useTheme();
  const clearance = useTabBarClearance();
  const { month, isCurrent, today } = useMonth();
  const { categories, settings } = useStore();
  const { now, before } = useSummary(month);
  const { setView } = useCurrencyView();
  const { overall } = useBudgets(month);
  const cur = settings.currency;
  const p = pace(now, before, today);
  const lastName = monthName(addMonths(month, -1));
  const thisName = monthName(month);
  const todayIndex = isCurrent ? dayOfMonth(today) - 1 : daysInMonth(month) - 1;
  const foreignCount = now.otherCurrencies.reduce((s, o) => s + o.count, 0);
  const allCount = now.count + foreignCount;
  const catById = useMemo(() => new Map(categories.map((k) => [k.id, k])), [categories]);

  let paceLine = '';
  if (p) {
    const word = compareWords(p.delta, p.lastMonthByNow, cur);
    const when = isCurrent ? `by this day in ${lastName}` : lastName;
    paceLine = word === 'same' ? `About the same as ${when}` : `${formatMoney(Math.abs(p.delta), cur)} ${word} than ${when}`;
  }

  // Other currencies (the second one, and any other spent this month): one quiet line each in the
  // hero; tapping one shows its expenses. Nothing is ever converted.
  const otherCodes = useMemo(() => {
    const set = new Set<CurrencyCode>([...chosenCurrencies(settings), ...now.otherCurrencies.map((o) => o.currency)]);
    set.delete(cur);
    return [...set];
  }, [settings, now, cur]);
  const others = useMonthSummaries(month, otherCodes);
  const otherTotals = new Map(others);
  // At most two lines, so Home stays calm; the rest is one "more" link to Expenses.
  const allOther = otherCodes.map((code) => ({ code, total: otherTotals.get(code)?.total ?? 0 }));
  const otherLines = allOther.slice(0, 2);
  const moreCount = allOther.length - otherLines.length;

  const budget = overall.find((o) => o.currency === cur) ?? overall[0];
  const recent = useRecentExpenses(month, 5);

  const chartLabel = `Spending in ${thisName}: ${formatMoney(p?.spentByNow ?? now.total, cur)} so far${
    p ? `, compared with ${formatMoney(p.lastMonthByNow, cur)} by the same day in ${lastName}` : ''
  }.`;

  return (
    <View style={{ flex: 1, backgroundColor: c.ground }}>
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: clearance + space.l }}>
        <ScreenHero
          title={settings.firstName ? `Hello, ${settings.firstName}` : 'Hello'}
          leading={
            <Pressable
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              accessibilityHint="Your account, currencies, reminders and more"
              hitSlop={8}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
              <Avatar first={settings.firstName} last={settings.lastName} size={32} />
            </Pressable>
          }>
          <MonthSwitcher onBrand />
          <View style={{ marginTop: space.s, gap: space.xs }}>
            <T
              variant="total"
              tone="onBrand"
              numeric
              adjustsFontSizeToFit
              numberOfLines={1}
              minimumFontScale={0.6}
              accessibilityLabel={`${formatMoney(now.total, cur)} spent in ${thisName}`}>
              <CountUpMoney value={now.total} currency={cur} />
            </T>
            <T variant="body" tone="onBrandSoft">
              {isCurrent ? `Spent so far in ${thisName}` : `Spent in ${thisName}`}
            </T>
            {paceLine ? (
              <T variant="bodyStrong" tone="onBrand" style={{ marginTop: space.xs }}>
                {paceLine}
              </T>
            ) : null}
          </View>
          {now.total > 0 || before.total > 0 ? (
            <View style={{ marginTop: space.l }}>
              <SafePart name="pace chart" fallback={<PartUnavailable label="The chart" onBrand />}>
                <PaceChart
                  current={now.cumulative}
                  previous={before.cumulative}
                  todayIndex={todayIndex}
                  height={104}
                  labels={[`1 ${shortMonth(month)}`, isCurrent ? 'Today' : '', `${daysInMonth(month)} ${shortMonth(month)}`]}
                  accessibilityLabel={chartLabel}
                />
              </SafePart>
              <View style={{ flexDirection: 'row', gap: space.l, marginTop: space.s }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <Legend color={light.chartLine} label={thisName} />
                <Legend color={light.chartGhost} label={lastName} dashed />
              </View>
            </View>
          ) : null}
          {otherLines.map((o) => (
            <Pressable
              key={o.code}
              onPress={() => {
                setView(o.code);
                router.navigate('/expenses');
              }}
              accessibilityRole="button"
              accessibilityLabel={`${formatMoney(o.total, o.code)} spent in ${currencyInfo(o.code).name}`}
              accessibilityHint={`Shows your ${o.code} expenses`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.m, minHeight: 32, opacity: pressed ? 0.7 : 1 })}>
              <T variant="sub" tone="onBrandSoft" numeric style={{ flexShrink: 1 }} numberOfLines={1}>
                {currencyInfo(o.code).flag} Also {formatMoney(o.total, o.code)} in {o.code}
              </T>
              <IconChevronRight size={16} color={c.onBrandSoft} strokeWidth={STROKE} />
            </Pressable>
          ))}
          {moreCount > 0 ? (
            <Pressable
              onPress={() => router.navigate('/expenses')}
              accessibilityRole="link"
              accessibilityLabel={`${moreCount} more currencies`}
              accessibilityHint="Shows your expenses, one currency at a time"
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.s, minHeight: 32, opacity: pressed ? 0.7 : 1 })}>
              <T variant="sub" tone="onBrandSoft">
                + {moreCount} more {moreCount === 1 ? 'currency' : 'currencies'}
              </T>
              <IconChevronRight size={16} color={c.onBrandSoft} strokeWidth={STROKE} />
            </Pressable>
          ) : null}
        </ScreenHero>

        <View style={{ paddingHorizontal: space.l, gap: space.l, marginTop: space.l }}>
          {/* December only: this year's Wrapped story. */}
          <WrapCard seasonal />

          {/* One budget line; every budget is in Insights > Budgets. */}
          <Reveal order={1}>
            {budget ? (
              <Pressable
                onPress={() => router.navigate({ pathname: '/insights', params: { view: 'budgets' } })}
                accessibilityRole="button"
                accessibilityLabel={
                  budget.left >= 0
                    ? `${formatMoney(budget.left, budget.currency)} left of ${formatMoney(budget.budgeted, budget.currency)} budgeted`
                    : `${formatMoney(-budget.left, budget.currency)} over your budgets`
                }
                accessibilityHint="Opens your budgets"
                style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
                <Panel>
                  <View style={{ paddingVertical: space.m, gap: space.s }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
                      <View style={{ flex: 1 }}>
                        <T variant="headline" numeric>
                          {budget.left >= 0 ? `${formatMoney(budget.left, budget.currency)} left` : `${formatMoney(-budget.left, budget.currency)} over`}
                        </T>
                        <T variant="sub" tone="inkSoft" numeric>
                          of {formatMoney(budget.budgeted, budget.currency)} budgeted{budget.overCount ? ` · ${budget.overCount} over` : ''}
                        </T>
                      </View>
                      <IconChevronRight size={20} color={c.inkMute} strokeWidth={STROKE} />
                    </View>
                    <BudgetBar spent={budget.spent} budget={budget.budgeted} mark={budgetPace(budget.spent, budget.budgeted, month, today)?.fraction} />
                  </View>
                </Panel>
              </Pressable>
            ) : (
              <Panel>
                <View style={{ paddingVertical: space.m, gap: space.xs }}>
                  <T variant="headline">No budgets yet</T>
                  <T variant="sub" tone="inkSoft">
                    Give a category a monthly limit and see what’s left.
                  </T>
                  <LinkButton label="Set a budget" onPress={() => router.push('/categories')} />
                </View>
              </Panel>
            )}
          </Reveal>

          <Reveal order={2}>
            {allCount === 0 ? (
              <Panel>
                <View style={{ paddingVertical: space.l, gap: space.s }}>
                  <T variant="title">Nothing logged in {thisName} yet</T>
                  <T variant="body" tone="inkSoft">
                    Tap + after you pay for something. Your month builds up here.
                  </T>
                </View>
              </Panel>
            ) : (
              <Panel
                title="Latest"
                action={<LinkButton role="link" label="See all" accessibilityHint={`Shows all ${allCount} expenses`} onPress={() => router.navigate('/expenses')} />}>
                {recent.map((e, i) => {
                  const cat = catById.get(e.categoryId);
                  return (
                    <Row
                      key={e.id}
                      leading={cat ? <IconDisc icon={cat.icon} size={36} /> : undefined}
                      title={e.note || cat?.name || 'Expense'}
                      subtitle={`${cat?.name ?? 'Other'} · ${shortDay(e.day)}`}
                      trailing={formatMoney(e.amount, e.currency)}
                      onPress={() => router.push({ pathname: '/expense/[id]', params: { id: e.id } })}
                      accessibilityHint="Opens this expense to edit"
                      divider={i < recent.length - 1}
                    />
                  );
                })}
              </Panel>
            )}
          </Reveal>
        </View>
      </ScrollView>
    </View>
  );
}

function Legend({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Svg width={18} height={4}>
        <Line x1={0} y1={2} x2={18} y2={2} stroke={color} strokeWidth={2} strokeDasharray={dashed ? '4 5' : undefined} />
      </Svg>
      <T variant="caption" tone="onBrandSoft">
        {label}
      </T>
    </View>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
