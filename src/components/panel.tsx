import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { T } from './text';

/**
 * A rounded panel. `dark` used to force the dark palette in both modes; panels now follow the scheme
 * (white in light mode, like the web app's cards). The prop is kept so callers don't change.
 */
export function Panel({
  title,
  action,
  children,
  style,
}: {
  dark?: boolean;
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const body = (
    <PanelBody title={title} action={action} style={style}>
      {children}
    </PanelBody>
  );
  return body;
}

function PanelBody({ title, action, children, style }: { title?: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: radius.xxl, borderWidth: 1, borderColor: c.line, boxShadow: c.cardShadow, paddingHorizontal: space.l, paddingTop: title ? space.l : space.xs, paddingBottom: space.xs }, style]}>
      {title ? (
        <View accessibilityRole="header" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, minHeight: 28 }}>
          <T variant="title">{title}</T>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}
