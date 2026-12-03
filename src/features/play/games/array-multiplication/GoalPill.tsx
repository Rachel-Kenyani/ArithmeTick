import { StyleSheet, Text, View } from "react-native";

import { scaleText, useTextScale } from "@/hooks/useTextScale";
import { colors, fonts } from "@/theme";

import type { ArrayPhase, Puzzle } from "./logic";

export function GoalPill({ pz, phase, feedback }: Readonly<{ pz: Puzzle; phase: ArrayPhase; feedback: string | null }>) {
  const building = phase === "build" || phase === "show" || phase === "locked";
  const scale = useTextScale();
  let label = `${pz.rows} rows of ${pz.cols} make ${pz.count} seeds!`;
  if (feedback) {
    label = feedback;
  } else if (building) {
    label = `Build ${pz.rows} rows of ${pz.cols}`;
  } else if (phase === "answer") {
    label = "How many seeds?";
  }
  return (
    <View style={[styles.pill, feedback ? styles.pillTry : null]} accessibilityLiveRegion="polite">
      {building && !feedback ? (
        <View style={{ width: pz.cols * 9, height: pz.rows * 9 }}>
          {Array.from({ length: pz.rows * pz.cols }, (_, i) => (
            <View key={i} style={[styles.dot, { left: (i % pz.cols) * 9, top: Math.floor(i / pz.cols) * 9 }]} />
          ))}
        </View>
      ) : null}
      <Text style={scaleText(styles.pillText, scale)}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.white, borderRadius: 24, borderWidth: 3, borderColor: colors.atMintDeep, paddingHorizontal: 16, paddingVertical: 6 },
  pillTry: { borderColor: colors.atYellow, backgroundColor: colors.atCream, flexShrink: 1 },
  pillText: { flexShrink: 1, fontFamily: fonts.textSemiBold, fontSize: 16, lineHeight: 20, color: colors.atInk, textAlign: "center" },
  dot: { position: "absolute", width: 7, height: 7, borderRadius: 2, backgroundColor: colors.atTealLight },
});
