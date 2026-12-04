import { IconRepeat } from '@tabler/icons-react-native';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { IconDisc } from '@/components/icon-disc';
import { STROKE } from '@/components/icons';
import { Panel } from '@/components/panel';
import { T } from '@/components/text';
import { useToast } from '@/components/toast';
import { useActions, useStore } from '@/data/store';
import { monthName, parseDay } from '@/domain/dates';
import { formatMoney } from '@/domain/money';
import { describeRule } from '@/domain/recurring';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** Settings → Recurring expenses: every repeating expense, when it comes next, and a way to stop it. */
export default function Recurring() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { settings, categories } = useStore();
  const { stopRecurring } = useActions();
  const toast = useToast();
  const names = new Map(categories.map((k) => [k.id, k]));
  const rules = settings.recurring;

  return (
    <ScrollView style={{ backgroundColor: c.ground }} contentContainerStyle={{ padding: space.l, paddingBottom: insets.bottom + space.xxl, gap: space.m }}>
      {rules.length === 0 ? (
        <Panel>
          <View style={{ paddingVertical: space.l, gap: space.s }}>
            <IconRepeat size={28} color={c.accent} strokeWidth={STROKE} />
            <T variant="title">No recurring expenses</T>
            <T variant="body" tone="inkSoft">
              For rent, subscriptions or a data plan: when you add the expense, choose Repeat every month or every week. Pockitly then adds it for you on that day.
            </T>
          </View>
        </Panel>
      ) : (
        rules.map((r) => {
          const cat = names.get(r.categoryId);
          const next = parseDay(r.next);
          return (
            <Panel key={r.id}>
              <View style={{ paddingVertical: space.l, gap: space.m }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
                  {cat ? <IconDisc icon={cat.icon} size={40} /> : null}
                  <View style={{ flex: 1 }}>
                    <T variant="bodyStrong" numberOfLines={1}>
                      {r.note || cat?.name || 'Expense'}
                    </T>
                    <T variant="sub" tone="inkSoft">
                      {describeRule(r)}
                    </T>
                  </View>
                  <T variant="bodyStrong" numeric>
                    {formatMoney(r.amount, r.currency)}
                  </T>
                </View>
                <T variant="sub" tone="inkMute">
                  Next: {next.getDate()} {monthName(r.next.slice(0, 7) as never)} {next.getFullYear()}
                </T>
                <Button
                  label="Stop repeating"
                  variant="secondary"
                  onPress={() =>
                    stopRecurring(r.id)
                      .then(() => toast({ message: 'Stopped. The expenses it already added stay.', success: true }))
                      .catch(() => toast({ message: 'That couldn’t be saved. Try again.' }))
                  }
                />
              </View>
            </Panel>
          );
        })
      )}
    </ScrollView>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
