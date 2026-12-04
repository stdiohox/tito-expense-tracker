import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { BudgetBar } from '@/components/budget-bar';
import { BudgetCard } from '@/components/budget-card';
import { LinkButton } from '@/components/link-button';
import { MonthSwitcher } from '@/components/month-switcher';
import { Panel } from '@/components/panel';
import { Reveal } from '@/components/reveal';
import { ScreenHero } from '@/components/screen-hero';
import { useTabBarClearance } from '@/components/tab-bar';
import { T } from '@/components/text';
import { CountUpMoney } from '@/components/use-count-up';
import { useBudgets } from '@/data/budgets';
import { useMonth } from '@/data/month';
import { budgetPace } from '@/domain/budget-pace';
import type { BudgetOverall } from '@/domain/budgets';
import { monthName } from '@/domain/dates';
import { currencyInfo, formatMoney } from '@/domain/money';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * Budgets: what is left to spend this month (the hero), the overall budgeted, spent and left for
 * each currency, then every budget. Each currency stays on its own; nothing is converted.
 */
export default function Budgets() {
  const { c } = useTheme();
  const clearance = useTabBarClearance();
  const { month, today, isCurrent } = useMonth();
  const { lines, overall } = useBudgets(month);
  const first = overall[0];
  const name = monthName(month);

  return (
    <ScrollView style={{ backgroundColor: c.ground }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: clearance + space.l }}>
      <ScreenHero title="Budgets">
        <MonthSwitcher onBrand />
        {first ? (
          <>
            <T
              variant="total"
              tone="onBrand"
              numeric
              adjustsFontSizeToFit
              numberOfLines={1}
              minimumFontScale={0.6}
              accessibilityLabel={first.left >= 0 ? `${formatMoney(first.left, first.currency)} left to spend in ${name}` : `${formatMoney(-first.left, first.currency)} over budget in ${name}`}>
              <CountUpMoney value={Math.abs(first.left)} currency={first.currency} />
            </T>
            <T variant="sub" tone="onBrandSoft" numeric>
              {first.left >= 0 ? (isCurrent ? 'left to spend this month' : `left in ${name}`) : `over budget in ${name}`} · {formatMoney(first.budgeted, first.currency, { compact: true })} budgeted
            </T>
          </>
        ) : (
          <T variant="sub" tone="onBrandSoft">
            Give each category a monthly limit and see how much is left.
          </T>
        )}
      </ScreenHero>

      <View style={{ paddingHorizontal: space.l, gap: space.m, marginTop: space.m }}>
        {lines.length === 0 ? (
          <Reveal order={1}>
            <Panel>
              <View style={{ paddingVertical: space.l, gap: space.s }}>
                <T variant="headline">No budgets yet</T>
                <T variant="body" tone="inkSoft">
                  Set a monthly budget for any category, in any of your currencies. You can change or remove it any time.
                </T>
                <LinkButton label="Set a budget" onPress={() => router.push('/categories')} />
              </View>
            </Panel>
          </Reveal>
        ) : (
          <>
            <Reveal order={1} style={{ gap: space.m }}>
              {overall.map((o) => (
                <Overall key={o.currency} o={o} showCurrency={overall.length > 1} pace={budgetPace(o.spent, o.budgeted, month, today)?.fraction} />
              ))}
            </Reveal>

            <Reveal order={2} style={{ gap: space.s }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xs }}>
                <T variant="title" accessibilityRole="header">
                  Your budgets
                </T>
                <LinkButton label="Add or change" onPress={() => router.push('/categories')} />
              </View>
              {pairs(lines).map((row) => (
                <View key={row[0].category.id} style={{ flexDirection: 'row', gap: space.m }}>
                  {row.map((b) => (
                    <BudgetCard
                      key={b.category.id}
                      category={b.category}
                      spent={b.total}
                      budget={b.budget}
                      currency={b.currency}
                      pace={budgetPace(b.total, b.budget, month, today)}
                      onPress={() => router.push({ pathname: '/category/[id]', params: { id: b.category.id } })}
                    />
                  ))}
                  {/* Same padding as a card, so a lone card stays exactly half width. */}
                  {row.length === 1 ? <View style={{ flex: 1, flexBasis: 0, padding: space.l }} /> : null}
                </View>
              ))}
            </Reveal>
          </>
        )}
      </View>
    </ScrollView>
  );
}

/** The overall for one currency: budgeted, spent, left (or over), and a bar with today's pace mark. */
function Overall({ o, showCurrency, pace }: { o: BudgetOverall; showCurrency: boolean; pace?: number }) {
  const over = o.left < 0;
  const info = currencyInfo(o.currency);
  return (
    <Panel title={showCurrency ? `Overall · ${info.flag} ${o.currency}` : 'Overall'}>
      <View style={{ paddingVertical: space.m, gap: space.s }}>
        <View style={{ flexDirection: 'row', gap: space.m }}>
          <Figure label="Budgeted" value={formatMoney(o.budgeted, o.currency)} />
          <Figure label="Spent" value={formatMoney(o.spent, o.currency)} />
          <Figure label={over ? 'Over' : 'Left'} value={formatMoney(Math.abs(o.left), o.currency)} over={over} />
        </View>
        <BudgetBar spent={o.spent} budget={o.budgeted} mark={pace} />
        <T variant="caption" tone={o.overCount ? 'burgundy' : 'inkMute'}>
          {o.count} {o.count === 1 ? 'budget' : 'budgets'}
          {o.overCount ? ` · ${o.overCount} over` : ' · none over'}
        </T>
      </View>
    </Panel>
  );
}

function Figure({ label, value, over }: { label: string; value: string; over?: boolean }) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }} accessible accessibilityLabel={`${label}: ${value}`}>
      <T variant="caption" tone="inkMute">
        {label}
      </T>
      <T variant="bodyStrong" tone={over ? 'burgundy' : 'ink'} numeric numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </T>
    </View>
  );
}

/** Splits a list into rows of two for the budget grid. */
function pairs<X>(list: X[]): X[][] {
  const rows: X[][] = [];
  for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2));
  return rows;
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
