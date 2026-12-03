import { useEffect } from "react";
import { StyleSheet, Text } from "react-native";
import Animated, { ReduceMotion, ZoomIn, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { colors, fonts } from "@/theme";

import { keyframes } from "@/features/play/games/shared/motion";
import { stoneLabel } from "./trackLogic";

const POP = ZoomIn.springify().stiffness(380).damping(20).reduceMotion(ReduceMotion.System);

export function Stone({
  n,
  place,
  before,
  intro,
  size,
  gap,
  active,
  justFilled,
  hint,
  solved,
  hop,
  reduced,
}: Readonly<{
  n: number;
  /** 1-based position on the track, so a screen reader can say which stone this is. */
  place: number;
  /** The number on the stone before, when it is showing. */
  before?: number;
  /** Read before the first stone, so the track says what it is counting. */
  intro?: string;
  size: number;
  gap: boolean;
  active: boolean;
  justFilled: boolean;
  hint: boolean;
  solved: boolean;
  hop?: { n: number; delayMs: number };
  reduced: boolean;
}>) {
  const y = useSharedValue(0);
  useEffect(() => {
    if (!hop) return;
    y.set(keyframes(reduced ? [0, -4, 0] : [0, -16, 0, -6, 0], 700, hop.delayMs));
  }, [hop, reduced, y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  return (
    <Animated.View
      style={[
        styles.stone,
        { width: size, height: size, borderRadius: size * 0.3 },
        gap ? styles.gap : null,
        active ? styles.active : null,
        justFilled ? styles.filled : null,
        solved ? styles.win : null,
        st,
      ]}
      accessible
      accessibilityLabel={stoneLabel({ n, place, before, intro, gap, active })}
    >
      {gap ? (
        <Text style={[styles.num, styles.ask, { fontSize: size * (n >= 100 ? 0.34 : 0.42) }, hint ? styles.ghost : null]}>{hint ? n : "?"}</Text>
      ) : (
        <Animated.Text entering={justFilled ? POP : undefined} style={[styles.num, { fontSize: size * (n >= 100 ? 0.34 : 0.42) }]}>
          {n}
        </Animated.Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stone: { alignItems: "center", justifyContent: "center", backgroundColor: colors.white, borderWidth: 3, borderColor: "rgba(0,79,74,0.2)" },
  gap: { backgroundColor: colors.atMint, borderStyle: "dashed", borderColor: "rgba(0,111,104,0.55)" },
  active: { borderColor: colors.atYellow, borderStyle: "solid", borderWidth: 4, backgroundColor: colors.atYellowSoft },
  filled: { borderColor: colors.atTeal, backgroundColor: colors.atGlow },
  win: { borderColor: "#E0A800" },
  num: { fontFamily: fonts.displayBold, color: colors.atInk },
  ask: { color: colors.atTeal },
  ghost: { opacity: 0.35 },
});
