import { IconCalendarEvent } from '@tabler/icons-react-native';
import * as Linking from 'expo-linking';

import { Button } from '@/components/button';
import { STROKE } from '@/components/icons';
import { useToast } from '@/components/toast';
import { BOOKING_URL, COACH } from '@/data/market';
import { useTheme } from '@/theme/use-theme';

/** "Before you buy, talk to Oreolorun Titobi": opens his booking page (coming soon until BOOKING_URL is set). */
export function CoachButton() {
  const { c } = useTheme();
  const toast = useToast();
  const book = async () => {
    if (!BOOKING_URL) return toast({ message: `Booking with ${COACH} is coming soon.` });
    await Linking.openURL(BOOKING_URL).catch(() => toast({ message: 'The booking page couldn’t open.' }));
  };
  // Outlined: clearly a button, without a heavy solid block over the market data.
  return <Button variant="outline" label={`Before you buy, talk to ${COACH}`} icon={<IconCalendarEvent size={20} color={c.accent} strokeWidth={STROKE} />} onPress={book} />;
}
