import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme";
import { NumberTile } from "@/features/play/games/shared/components/NumberTile";

import type { ArrayPhase, Puzzle } from "./logic";

export function Equation({ pz, phase }: Readonly<{ pz: Puzzle; phase: ArrayPhase }>) {
  const known = phase === "solved";
  const tile = 42;
  const font = 24;
  const op = (sign: string) => <Text style={styles.op}>{sign}</Text>;
  return (
    <View
      style={[styles.strip, known ? styles.stripWin : null]}
      accessible
      accessibilityLabel={known ? `${pz.rows} times ${pz.cols} equals ${pz.count}` : `${pz.rows} times ${pz.cols} equals what?`}
    >
      <NumberTile value={pz.rows} tone="total" size={tile} fontSize={font} />
      {op("×")}
      <NumberTile value={pz.cols} tone="five" size={tile} fontSize={font} />
      {op("=")}
      <NumberTile value={known ? pz.count : "?"} tone={known ? "win" : "ask"} size={tile} fontSize={font} />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.white, borderRadius: 999, borderWidth: 3, borderColor: colors.atMintDeep, paddingHorizontal: 18, paddingVertical: 6 },
  stripWin: { borderColor: "#E0A800", backgroundColor: colors.atCream },
  op: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.atInk },
});
