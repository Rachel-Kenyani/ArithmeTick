import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { colors, fonts } from "@/theme";

import { partStyles } from "../place-value/parts";

function FractionFace({ top, bottom }: Readonly<{ top: number; bottom: number }>) {
  return (
    <>
      <Text style={styles.num}>{top}</Text>
      <View style={styles.bar} />
      <Text style={styles.num}>{bottom}</Text>
    </>
  );
}

/** One answer to tap: a stacked fraction, `top` over `bottom`. */
export function FractionChoice({ top, bottom, onPress }: Readonly<{ top: number; bottom: number; onPress: () => void }>) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${top} over ${bottom}`} style={[partStyles.choice, styles.fraction]}>
      <FractionFace top={top} bottom={bottom} />
    </Pressable>
  );
}

/** The right answer, left on screen in gold once solved. */
export function SolvedFraction({ bottom }: Readonly<{ bottom: number }>) {
  return (
    <Animated.View entering={FadeIn.duration(220)} style={[partStyles.choice, styles.fraction, styles.win]}>
      <FractionFace top={1} bottom={bottom} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fraction: { minWidth: 64, paddingVertical: 6, gap: 2 },
  win: { borderColor: "#E0A800", backgroundColor: colors.atCream },
  num: { fontFamily: fonts.displayBold, fontSize: 24, lineHeight: 28, color: colors.atTeal },
  bar: { alignSelf: "stretch", height: 3, marginHorizontal: 8, borderRadius: 2, backgroundColor: colors.atTeal },
});
