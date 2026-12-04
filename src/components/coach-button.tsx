import { IconArrowUpRight } from '@tabler/icons-react-native';
import * as Linking from 'expo-linking';
import { Pressable, View } from 'react-native';

import { STROKE } from '@/components/icons';
import { T } from '@/components/text';
import { useToast } from '@/components/toast';
import { COACH_WEBSITE } from '@/data/market';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * "Speak to a finance coach before you buy": a card that opens the Finance Coach website, where
 * people book a session. Until COACH_WEBSITE is set it says the website is coming soon.
 */
export function CoachButton() {
  const { c } = useTheme();
  const toast = useToast();
  const open = async () => {
    if (!COACH_WEBSITE) return toast({ message: 'Booking a finance coach is coming soon.' });
    await Linking.openURL(COACH_WEBSITE).catch(() => toast({ message: 'The website couldn’t open. Try again.' }));
  };
  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel="Speak to a finance coach before you buy"
      accessibilityHint="Opens the finance coach’s website, where you can book a session"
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
        <T variant="bodyStrong">Speak to a finance coach before you buy</T>
        <T variant="sub" tone="inkSoft">
          Visit the website to book a session
        </T>
      </View>
      <View style={{ width: 36, height: 36, borderRadius: radius.pill, backgroundColor: c.accentTint, alignItems: 'center', justifyContent: 'center' }}>
        <IconArrowUpRight size={20} color={c.accent} strokeWidth={STROKE} />
      </View>
    </Pressable>
  );
}
