import { StyleSheet, View, type ViewStyle } from "react-native";

import BadgeArt from "@/components/illustrations/BadgeArt";
import type { BadgeDef, BadgeTone } from "@/data/badges";
import { colors } from "@/theme";

export interface BadgeMedallionProps {
  badge: BadgeDef;
  earned?: boolean;
  size?: number;
  shine?: boolean;
  style?: ViewStyle;
}

const RING: Record<BadgeTone, string> = {
  teal: "#00a294",
  purple: "#8457d2",
  yellow: "#ffc83a",
  plum: "#b8457f",
  leaf: "#79ae2d",
};

export default function BadgeMedallion({ badge, earned = true, size = 96, style }: Readonly<BadgeMedallionProps>) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={earned ? badge.name : `${badge.name}, not won yet`}
      style={[
        styles.medal,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: Math.max(2, size * 0.08),
          borderColor: RING[badge.tone],
        },
        earned ? null : styles.goal,
        style,
      ]}
    >
      <View style={{ opacity: earned ? 1 : 0.4 }}>
        <BadgeArt id={badge.id} size={size * 0.62} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  medal: { backgroundColor: colors.atCream, alignItems: "center", justifyContent: "center" },
  // A badge not won yet is a goal, not a locked door: its own colour, a dashed ring and a faded picture.
  goal: { backgroundColor: colors.white, borderStyle: "dashed" },
});
