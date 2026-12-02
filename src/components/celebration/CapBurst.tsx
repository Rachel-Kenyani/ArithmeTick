import LottieView from "lottie-react-native";
import { StyleSheet, View } from "react-native";

import { useCalmMotion } from "@/hooks/useCalm";

const BURST = require("../../../assets/lottie/cap-burst.json");

/**
 * The celebration burst: bottle tops and leaves pop out and fall, plays once. Made from the game's own pieces instead
 * of generic sparkles (built by scripts/make-celebration-lottie.mjs). Centred on its parent, or on `at` when given.
 * Shows nothing when Reduce Motion or Calm mode is on.
 */
export default function CapBurst({ size, at }: Readonly<{ size: number; at?: { x: number; y: number } }>) {
  const still = useCalmMotion();
  if (still) return null;
  const place = at ? { left: at.x - size / 2, top: at.y - size / 2 } : null;
  return (
    <View pointerEvents="none" style={place ? [styles.point, place, { width: size, height: size }] : styles.centre}>
      <LottieView source={BURST} autoPlay loop={false} style={{ width: size, height: size }} />
    </View>
  );
}

const styles = StyleSheet.create({
  point: { position: "absolute", zIndex: 30 },
  centre: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", overflow: "visible", zIndex: 30 },
});
