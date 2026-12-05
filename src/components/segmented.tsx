import { Pressable, ScrollView, View } from "react-native";

import { TARGET, radius, space } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { T } from "./text";

export type SegmentedOption<K extends string> = {
  key: K;
  label: string;
  a11yLabel?: string;
};

/**
 * A pill track of mutually exclusive options (DESIGN.md, Chips / segmented control): ground track,
 * the selected option as a surface pill with Ink text. A radiogroup for screen readers. With more
 * than three options (many currencies) the pills keep their natural width and the track scrolls
 * sideways, so nothing is squeezed on a narrow phone.
 */
export function Segmented<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: SegmentedOption<K>[];
  value: K;
  onChange: (key: K) => void;
}) {
  const { c } = useTheme();
  const scroll = options.length > 3;
  const pills = options.map((o) => {
    const on = o.key === value;
    return (
      <Pressable
        key={o.key}
        onPress={() => onChange(o.key)}
        accessibilityRole="radio"
        accessibilityState={{ checked: on, selected: on }}
        accessibilityLabel={o.a11yLabel ?? o.label}
        style={{
          ...(scroll ? { paddingHorizontal: space.m } : { flex: 1 }),
          minHeight: TARGET,
          borderRadius: radius.pill,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: on ? c.surface : "transparent",
        }}
      >
        <T variant="sub" tone={on ? "ink" : "inkMute"} numberOfLines={1}>
          {o.label}
        </T>
      </Pressable>
    );
  });
  const track = {
    flexDirection: "row",
    backgroundColor: c.ground,
    borderRadius: radius.pill,
    padding: 2,
  } as const;
  if (!scroll)
    return (
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={track}
      >
        {pills}
      </View>
    );
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexGrow: 0 }}
      contentContainerStyle={track}
    >
      {pills}
    </ScrollView>
  );
}
