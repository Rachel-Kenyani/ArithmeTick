import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  ReduceMotion,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";

import BasketArt from "@/components/illustrations/BasketArt";
import CounterFace, {
  type CounterItem,
} from "@/features/play/components/CounterFace";
import { CountBubble } from "@/features/play/games/shared/components/CountBubble";
import { NumberTile } from "@/features/play/games/shared/components/NumberTile";
import { keyframes } from "@/features/play/games/shared/motion";
import { colors, fonts } from "@/theme";

import { itemName, paletteFor, type Fx, type FxMap, type Step } from "./takeAwayLogic";
import { Lockable } from "@/features/play/games/shared/playLock";

const POP_IN = ZoomIn.springify()
  .stiffness(380)
  .damping(20)
  .reduceMotion(ReduceMotion.System);

interface CounterProps {
  item: CounterItem;
  slot: number;
  size: number;
  fx?: Fx;
  reduced: boolean;
  onPress?: (slot: number) => void;
  label: string;
}

export function Counter({
  item,
  slot,
  size,
  fx,
  reduced,
  onPress,
  label,
}: Readonly<CounterProps>) {
  const fy = useSharedValue(0);

  useEffect(() => {
    if (!fx) return;
    fy.set(
      keyframes(reduced ? [0, -4, 0] : [0, -18, 0, -7, 0], 750, fx.delayMs),
    );
  }, [fx, reduced, fy]);

  const st = useAnimatedStyle(() => ({
    transform: [{ translateY: fy.get() }],
  }));

  return (
    <Lockable>
    <Pressable
      disabled={!onPress}
      onPress={() => onPress?.(slot)}
      accessible
      accessibilityRole={onPress ? "button" : "image"}
      accessibilityLabel={label}
    >
      <Animated.View style={[{ width: size, height: size }, st]}>
        <CounterFace
          item={item}
          palette={paletteFor(slot)}
          size={size * 0.92}
        />
        {fx?.label ? (
          <CountBubble
            key={fx.n}
            label={fx.label}
            delayMs={fx.delayMs}
            size={size}
          />
        ) : null}
      </Animated.View>
    </Pressable>
    </Lockable>
  );
}

/** Brijo's basket, filling up with whatever has been taken away. */
export function TakeAwayBasket({
  item,
  taken,
  fx,
  reduced,
  cell,
}: Readonly<{
  item: CounterItem;
  taken: readonly number[];
  fx: FxMap;
  reduced: boolean;
  cell: number;
}>) {
  const basketItem = Math.round(cell * 0.62);
  return (
    <View
      style={[
        styles.basket,
        {
          width: Math.min(320, cell * 5 + 40),
          height: Math.round(basketItem * 3.4),
        },
      ]}
      accessible
      accessibilityLabel={`${taken.length} in Brijo's basket`}
    >
      <BasketArt />
      <View style={[styles.basketItems, { top: basketItem * 0.7 }]}>
        {taken.map((slot) => (
          <Animated.View key={slot} entering={POP_IN}>
            <Counter
              item={item}
              slot={slot}
              size={basketItem}
              fx={fx[slot]}
              reduced={reduced}
              label={`${itemName(item)} in Brijo's basket`}
            />
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

export function Choices({
  options,
  onPick,
}: Readonly<{ options: readonly number[]; onPick: (n: number) => void }>) {
  return (
    <Lockable entering={FadeIn.duration(220)} style={styles.choices}>
      {options.map((n) => (
        <Pressable
          key={n}
          onPress={() => onPick(n)}
          accessibilityRole="button"
          accessibilityLabel={`${n} left`}
          style={styles.choice}
        >
          <Text style={styles.choiceText}>{n}</Text>
        </Pressable>
      ))}
    </Lockable>
  );
}

export function Equation({
  start,
  away,
  left,
  step,
}: Readonly<{ start: number; away: number; left: number; step: Step }>) {
  const tile = 46;
  const font = 26;
  const awayKnown = step !== "watch";
  const awayWord = awayKnown ? away : "what";
  const solved = step === "solved";
  const op = (s: string) => <Text style={styles.op}>{s}</Text>;
  return (
    <View
      style={[styles.strip, solved ? styles.stripWin : null]}
      accessible
      accessibilityLabel={
        solved
          ? `${start} take away ${away} equals ${left}`
          : `${start} take away ${awayWord} equals what?`
      }
    >
      <NumberTile value={start} tone="total" size={tile} fontSize={font} />
      {op("−")}
      <NumberTile
        value={awayKnown ? away : "?"}
        tone={awayKnown ? "five" : "ask"}
        size={tile}
        fontSize={font}
      />
      {op("=")}
      <NumberTile
        value={solved ? left : "?"}
        tone={solved ? "win" : "ask"}
        size={tile}
        fontSize={font}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: colors.atMintDeep,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  stripWin: { borderColor: "#E0A800", backgroundColor: colors.atCream },
  op: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.atInk },
  choices: { flexDirection: "row", gap: 12 },
  choice: {
    minWidth: 68,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.atTealLight,
    alignItems: "center",
  },
  choiceText: {
    fontFamily: fonts.displayBold,
    fontSize: 26,
    color: colors.atTeal,
  },
  basket: { alignItems: "center" },
  basketItems: {
    position: "absolute",
    left: 28,
    right: 28,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 2,
  },
});
