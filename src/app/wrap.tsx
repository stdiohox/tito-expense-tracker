import { IconX } from '@tabler/icons-react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientFill } from '@/components/gradient-fill';
import { IconDisc } from '@/components/icon-disc';
import { STROKE } from '@/components/icons';
import { canOpenWrap } from '@/components/wrap-card';
import { Reveal } from '@/components/reveal';
import { T } from '@/components/text';
import { useYearWrap } from '@/data/wrap';
import { monthName, shortMonth } from '@/domain/dates';
import { currencyInfo, formatMoney } from '@/domain/money';
import { WEEKDAYS, type YearWrap } from '@/domain/wrap';
import { dark, radius, space, TARGET } from '@/theme/tokens';
import { AppearanceProvider, hexAlpha } from '@/theme/use-theme';

/**
 * Year Wrapped: the year in money as a story. Tap the right of the screen for the next card, the
 * left to go back, ✕ to close. Always on the dark brand gradient (like a story), whatever the
 * Appearance setting. Nothing auto-advances, so everyone reads at their own pace.
 */
export default function WrapScreen() {
  const params = useLocalSearchParams<{ year?: string }>();
  const year = Number(params.year) || new Date().getFullYear();
  // This year's story opens only in December (also when reached by a link).
  if (!canOpenWrap(year, new Date())) return <Redirect href="/" />;
  return <WrapStory year={year} />;
}

function WrapStory({ year }: { year: number }) {
  const wrap = useYearWrap(year);
  const slides = buildSlides(wrap);
  const [i, setI] = useState(0);
  const insets = useSafeAreaInsets();
  const at = Math.min(i, slides.length - 1);
  const slide = slides[at];
  const last = at === slides.length - 1;
  const next = () => (last ? router.back() : setI(at + 1));
  const back = () => setI(Math.max(0, at - 1));

  return (
    <AppearanceProvider mode="dark">
      <View style={{ flex: 1, backgroundColor: dark.brandStart }}>
        <GradientFill from={slide.from} to={slide.to} diagonal />
        <View style={{ flex: 1, paddingTop: insets.top + space.s, paddingBottom: insets.bottom + space.l, paddingHorizontal: space.l }}>
          {/* Story progress: one bar per card. */}
          <View accessible={false} style={{ flexDirection: 'row', gap: 4 }}>
            {slides.map((s, n) => (
              <View key={s.key} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: hexAlpha('#FFFFFF', n <= at ? 0.95 : 0.3) }} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.s }}>
            <T variant="caption" tone="onBrandSoft">
              Pockitly Wrapped · {year}
            </T>
            <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close Wrapped" hitSlop={8} style={{ width: TARGET, height: TARGET, alignItems: 'flex-end', justifyContent: 'center' }}>
              <IconX size={24} color={dark.onBrand} strokeWidth={STROKE} />
            </Pressable>
          </View>

          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Reveal key={slide.key} style={{ gap: space.m }}>
              {slide.body}
            </Reveal>
          </View>

          <T variant="caption" tone="onBrandSoft" style={{ textAlign: 'center' }}>
            {last ? 'Tap to finish' : `${at + 1} of ${slides.length} · tap to continue`}
          </T>
        </View>

        {/* Tap zones: the left third goes back, the rest goes on. Below the ✕ row so it stays tappable. */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: insets.top + 64, flexDirection: 'row' }}>
          <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Previous card" disabled={at === 0} style={{ flex: 1 }} />
          <Pressable onPress={next} accessibilityRole="button" accessibilityLabel={last ? 'Finish' : 'Next card'} style={{ flex: 2 }} />
        </View>
      </View>
    </AppearanceProvider>
  );
}

type Slide = { key: string; from: string; to: string; body: ReactNode };

const NAVY = dark.brandStart;
const ROYAL = dark.brandMid;
const ELECTRIC = dark.brandEnd;

function buildSlides(w: YearWrap): Slide[] {
  const cur = w.currency;
  const money = (v: number) => formatMoney(v, cur);
  const slides: Slide[] = [
    {
      key: 'intro',
      from: NAVY,
      to: ELECTRIC,
      body: (
        <>
          <T variant="hero" tone="onBrand">
            Your {w.year},{'\n'}wrapped
          </T>
          <T variant="body" tone="onBrandSoft">
            {w.count ? 'A look back at where your money went, and how you handled it.' : `Nothing logged in ${w.year} yet. Your Wrapped fills in as you add expenses.`}
          </T>
        </>
      ),
    },
  ];
  if (!w.count) return slides;

  slides.push({
    key: 'total',
    from: ROYAL,
    to: NAVY,
    body: (
      <>
        <T variant="title" tone="onBrandSoft">
          In {w.year} you spent
        </T>
        <T variant="total" tone="onBrand" numeric adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.5}>
          {money(w.total)}
        </T>
        <T variant="body" tone="onBrandSoft">
          across {w.count.toLocaleString('en-US')} {w.count === 1 ? 'payment' : 'payments'}, about {formatMoney(w.perMonth, cur, { compact: true })} a month.
        </T>
        {w.vsLastYear !== null ? (
          <Pill>
            {w.vsLastYear === 0 ? `The same as ${w.year - 1}` : `${Math.abs(w.vsLastYear)}% ${w.vsLastYear > 0 ? 'more' : 'less'} than ${w.year - 1}`}
          </Pill>
        ) : null}
        {w.others.length ? (
          <T variant="sub" tone="onBrandSoft">
            {w.others.length <= 2
              ? `Plus ${w.others.map((o) => `${formatMoney(o.total, o.currency)} in ${currencyInfo(o.currency).name}`).join(' and ')}, kept separate.`
              : `Plus spending in ${w.others.length} other currencies, each kept separate.`}
          </T>
        ) : null}
      </>
    ),
  });

  const top = w.categories[0];
  if (top) {
    slides.push({
      key: 'top',
      from: NAVY,
      to: ROYAL,
      body: (
        <>
          <T variant="title" tone="onBrandSoft">
            Your number one
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
            <IconDisc icon={top.category.icon} size={56} />
            <T variant="largeTitle" tone="onBrand" style={{ flex: 1 }}>
              {top.category.name}
            </T>
          </View>
          <T variant="body" tone="onBrandSoft">
            {money(top.total)}, {Math.round(top.share * 100)}% of everything you spent.
          </T>
          <View style={{ gap: space.s, marginTop: space.s }}>
            {w.categories.slice(0, 5).map((c, n) => (
              <View key={c.category.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
                <T variant="headline" tone="onBrandSoft" style={{ width: 20 }}>
                  {n + 1}
                </T>
                <T variant="bodyStrong" tone="onBrand" style={{ flex: 1 }} numberOfLines={1}>
                  {c.category.name}
                </T>
                <T variant="bodyStrong" tone="onBrand" numeric>
                  {formatMoney(c.total, cur, { compact: true })}
                </T>
              </View>
            ))}
          </View>
        </>
      ),
    });
  }

  if (w.biggestMonth) {
    const max = w.biggestMonth.total;
    slides.push({
      key: 'months',
      from: ROYAL,
      to: ELECTRIC,
      body: (
        <>
          <T variant="title" tone="onBrandSoft">
            Your biggest month
          </T>
          <T variant="largeTitle" tone="onBrand">
            {monthName(w.biggestMonth.month)}
          </T>
          <T variant="body" tone="onBrandSoft">
            {money(w.biggestMonth.total)}
            {w.quietestMonth ? `. Your quietest was ${monthName(w.quietestMonth.month)}, at ${formatMoney(w.quietestMonth.total, cur, { compact: true })}.` : '.'}
          </T>
          <View
            accessible
            accessibilityLabel={`Spending by month: ${w.months.map((m) => `${monthName(m.month)} ${formatMoney(m.total, cur, { compact: true })}`).join(', ')}`}
            style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 140, marginTop: space.m }}>
            {w.months.map((m) => (
              <View key={m.month} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View
                  style={{
                    width: '100%',
                    height: Math.max(3, (m.total / max) * 110),
                    borderRadius: 4,
                    backgroundColor: hexAlpha('#FFFFFF', m.month === w.biggestMonth!.month ? 0.95 : 0.4),
                  }}
                />
                <T variant="caption" tone="onBrandSoft" style={{ fontSize: 10 }}>
                  {shortMonth(m.month).slice(0, 1)}
                </T>
              </View>
            ))}
          </View>
        </>
      ),
    });
  }

  if (w.biggest) {
    const b = w.biggest;
    const cat = w.categories.find((c) => c.category.id === b.categoryId)?.category;
    slides.push({
      key: 'biggest',
      from: NAVY,
      to: ELECTRIC,
      body: (
        <>
          <T variant="title" tone="onBrandSoft">
            Your biggest single spend
          </T>
          <T variant="total" tone="onBrand" numeric adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.5}>
            {money(b.amount)}
          </T>
          <T variant="body" tone="onBrandSoft">
            {cat ? `${cat.name}, ` : ''}on {Number(b.day.slice(8))} {monthName(b.day.slice(0, 7) as YearWrap['months'][number]['month'])}
            {b.note ? `: “${b.note}”` : '.'}
          </T>
        </>
      ),
    });
  }

  slides.push({
    key: 'habits',
    from: ROYAL,
    to: NAVY,
    body: (
      <>
        <T variant="title" tone="onBrandSoft">
          You showed up
        </T>
        <Stat value={`${w.daysLogged}`} label={w.daysLogged === 1 ? 'day with something logged' : 'days with something logged'} />
        <Stat value={`${w.longestStreak}`} label={w.longestStreak === 1 ? 'day: your longest streak' : 'days in a row: your longest streak'} />
        {w.busiestWeekday !== null ? <Stat value={WEEKDAYS[w.busiestWeekday]} label="was your busiest day for spending" /> : null}
      </>
    ),
  });

  if (w.budgets) {
    const { kept, tracked, bestCategory } = w.budgets;
    slides.push({
      key: 'budgets',
      from: NAVY,
      to: ROYAL,
      body: (
        <>
          <T variant="title" tone="onBrandSoft">
            Budgets
          </T>
          <T variant="total" tone="onBrand" numeric>
            {kept} of {tracked}
          </T>
          <T variant="body" tone="onBrandSoft">
            {kept === tracked
              ? 'Every budget, every month. Flawless.'
              : kept / tracked >= 0.75
                ? 'budget-months kept within your limits. Strong discipline.'
                : kept / tracked >= 0.5
                  ? 'budget-months kept within your limits. More hits than misses.'
                  : 'budget-months kept within your limits. Next year is a fresh start.'}
          </T>
          {bestCategory ? <Pill>Most consistent: {bestCategory.name}</Pill> : null}
          <T variant="caption" tone="onBrandSoft">
            Counted against your current budgets.
          </T>
        </>
      ),
    });
  }

  slides.push({
    key: 'persona',
    from: ELECTRIC,
    to: NAVY,
    body: (
      <>
        <T variant="title" tone="onBrandSoft">
          Your {w.year} money personality
        </T>
        <T variant="hero" tone="onBrand">
          {w.persona.title}
        </T>
        <T variant="body" tone="onBrandSoft">
          {w.persona.line}
        </T>
        <View style={{ marginTop: space.l, padding: space.l, borderRadius: radius.xl, backgroundColor: hexAlpha('#FFFFFF', 0.12), borderWidth: 1, borderColor: hexAlpha('#FFFFFF', 0.25), gap: space.s }}>
          <Line label="Spent" value={money(w.total)} />
          {top ? <Line label="Top category" value={top.category.name} /> : null}
          {w.biggestMonth ? <Line label="Biggest month" value={monthName(w.biggestMonth.month)} /> : null}
          <Line label="Days logged" value={`${w.daysLogged}`} />
          {w.budgets ? <Line label="Budgets kept" value={`${w.budgets.kept} of ${w.budgets.tracked}`} /> : null}
        </View>
        <T variant="caption" tone="onBrandSoft" style={{ textAlign: 'center' }}>
          Here’s to {w.year + 1}.
        </T>
      </>
    ),
  });
  return slides;
}

function Pill({ children }: { children: ReactNode }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: space.m, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: hexAlpha('#FFFFFF', 0.16) }}>
      <T variant="bodyStrong" tone="onBrand">
        {children}
      </T>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View>
      <T variant="largeTitle" tone="onBrand" numeric>
        {value}
      </T>
      <T variant="body" tone="onBrandSoft">
        {label}
      </T>
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.m }}>
      <T variant="sub" tone="onBrandSoft">
        {label}
      </T>
      <T variant="bodyStrong" tone="onBrand" numeric numberOfLines={1} style={{ flexShrink: 1 }}>
        {value}
      </T>
    </View>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
