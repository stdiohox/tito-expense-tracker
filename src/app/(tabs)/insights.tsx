import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Segmented } from '@/components/segmented';
import { BudgetsView } from '@/screens/budgets';
import { SpendingView } from '@/screens/spending';
import { space } from '@/theme/tokens';

type View_ = 'spending' | 'budgets';

/**
 * Insights: "how am I doing?" in one tab. Spending (the month's report, charts, export and Year
 * Wrapped) and Budgets (what's left, every budget), switched at the top. Links can open a side
 * directly: /insights?view=budgets.
 */
export default function Insights() {
  const params = useLocalSearchParams<{ view?: string }>();
  const view: View_ = params.view === 'budgets' ? 'budgets' : 'spending';
  const switcher = (
    <View style={{ marginTop: space.s, marginBottom: space.xs }}>
      <Segmented<View_>
        label="Insights"
        value={view}
        onChange={(next) => router.setParams({ view: next })}
        options={[
          { key: 'spending', label: 'Spending' },
          { key: 'budgets', label: 'Budgets' },
        ]}
      />
    </View>
  );
  return view === 'budgets' ? <BudgetsView switcher={switcher} /> : <SpendingView switcher={switcher} />;
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
