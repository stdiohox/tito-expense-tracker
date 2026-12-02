import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/components/text';
import { LEGAL_UPDATED, PRIVACY_POLICY, TERMS } from '@/domain/legal';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** The Privacy Policy (?doc=privacy, the default) or the Terms of Use (?doc=terms). */
export default function Legal() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const terms = doc === 'terms';
  const title = terms ? 'Terms of Use' : 'Privacy Policy';
  const sections = terms ? TERMS : PRIVACY_POLICY;

  return (
    <>
      <Stack.Screen options={{ title }} />
      <ScrollView style={{ backgroundColor: c.ground }} contentContainerStyle={{ paddingHorizontal: space.xl, paddingTop: space.m, paddingBottom: insets.bottom + space.xxl, gap: space.l }}>
        <View style={{ gap: space.xs }}>
          <T variant="largeTitle" accessibilityRole="header">
            {title}
          </T>
          <T variant="sub" tone="inkMute">
            Last updated {LEGAL_UPDATED}
          </T>
        </View>
        {sections.map((s) => (
          <View key={s.title} style={{ gap: space.s }}>
            <T variant="headline" accessibilityRole="header">
              {s.title}
            </T>
            {s.body.map((p, i) => (
              <T key={i} variant="body" tone="inkSoft">
                {p}
              </T>
            ))}
          </View>
        ))}
      </ScrollView>
    </>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
