import { IconArrowUpRight } from '@tabler/icons-react-native';
import * as Linking from 'expo-linking';
import { Pressable, View } from 'react-native';

import { STROKE } from '@/components/icons';
import { T } from '@/components/text';
import { useToast } from '@/components/toast';
import { COACH, COACH_TITLE, COACH_WEBSITE } from '@/data/market';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * "Talk to Oreolorun Titobi before you buy": a card that opens his Finance Coach website, where
 * people book with him. Until COACH_WEBSITE is set it says the website is coming soon.
 */
export function CoachButton() {
  const { c } = useTheme();
  const toast = useToast();
  const open = async () => {
    if (!COACH_WEBSITE) return toast({ message: `${COACH}’s website is coming soon.` });
    await Linking.openURL(COACH_WEBSITE).catch(() => toast({ message: 'The website couldn’t open. Try again.' }));
  };
  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={`Talk to ${COACH} before you buy`}
      accessibilityHint={`Opens ${COACH}’s ${COACH_TITLE} website, where you can book with him`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.m,
        minHeight: 64,
        paddingVertical: space.m,
        paddingHorizontal: space.l,
        borderRadius: radius.xl,
        backgroundColor: pressed ? c.accentTint : c.surface,
        borderWidth: 1,
        borderColor: c.line,
        boxShadow: c.cardShadow,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <T variant="bodyStrong">Talk to {COACH} before you buy</T>
        <T variant="sub" tone="inkSoft">
          Visit his {COACH_TITLE} website to book a session
        </T>
      </View>
      <View style={{ width: 36, height: 36, borderRadius: radius.pill, backgroundColor: c.accentTint, alignItems: 'center', justifyContent: 'center' }}>
        <IconArrowUpRight size={20} color={c.accent} strokeWidth={STROKE} />
      </View>
    </Pressable>
  );
}
