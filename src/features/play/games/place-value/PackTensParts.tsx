import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, ReduceMotion, ZoomIn } from "react-native-reanimated";

import type { CounterItem } from "@/features/play/components/CounterFace";

import { DragItem } from "./DragItem";
import { colors } from "@/theme";

import { Crate, Loose, TARGET, partStyles, type Bubble } from "./parts";
import { Lockable } from "@/features/play/games/shared/playLock";
import { around, itemWord } from "./packTensLogic";

const POP = ZoomIn.springify().stiffness(380).damping(20).reduceMotion(ReduceMotion.System);

type Bubbles = Partial<Record<string, Bubble>>;

export function PackCrate({
  item,
  cell,
  inCrate,
  handFilled,
  glow,
  onPress,
}: Readonly<{
  item: CounterItem;
  cell: number;
  inCrate: number;
  handFilled: boolean;
  glow: boolean;
  onPress: () => void;
}>) {
  return (
    <Lockable>
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Crate, ${inCrate} of 10${handFilled ? ". Tap to fill it" : ""}`}
      style={({ pressed }) => [pressed && handFilled ? styles.pressed : null]}
    >
      <Crate item={item} cell={cell} filled={inCrate} glow={glow} countLast />
    </Pressable>
    </Lockable>
  );
}

export function LooseSlot({
  item,
  pitch,
  size,
  packed,
  packing,
  bubble,
  onTap,
  onDrop,
}: Readonly<{
  item: CounterItem;
  pitch: number;
  size: number;
  packed: boolean;
  packing: boolean;
  bubble?: Bubble;
  onTap: () => void;
  onDrop: (x: number, y: number) => void;
}>) {
  return (
    <View style={[styles.slot, { width: pitch, height: pitch }]}>
      {packed ? null : (
        <DragItem
          enabled={packing}
          onTap={onTap}
          onDrop={onDrop}
          hitSlop={Math.max(0, Math.ceil((TARGET - pitch) / 2))}
          label={
            packing
              ? `${itemWord(item)}. Tap or drag it onto the crate`
              : itemWord(item)
          }
        >
          <Loose item={item} size={size} bubble={bubble} />
        </DragItem>
      )}
    </View>
  );
}

export function Choices({
  unit,
  target,
  onPick,
}: Readonly<{
  unit: "hundreds" | "tens" | "ones";
  target: number;
  onPick: (n: number) => void;
}>) {
  return (
    <Lockable entering={FadeIn.duration(220)} style={partStyles.choices}>
      {around(target).map((n) => (
        <Pressable
          key={n}
          onPress={() => onPick(n)}
          accessibilityRole="button"
          accessibilityLabel={`${n} ${unit}`}
          style={partStyles.choice}
        >
          <Text style={partStyles.choiceText}>{n}</Text>
        </Pressable>
      ))}
    </Lockable>
  );
}

/** The shelf where each closed crate lands; highlighted while the child counts them. */
export function CrateShelf({ item, count, focused, bubbles }: Readonly<{ item: CounterItem; count: number; focused: boolean; bubbles: Bubbles }>) {
  return (
    <View style={[styles.shelf, focused ? styles.focus : null]} accessible accessibilityLabel={`${count} full crates`}>
      <View style={styles.shelfCrates}>
        {Array.from({ length: count }, (_, i) => (
          <Animated.View key={i} entering={POP}>
            <Crate item={item} cell={9} bubble={bubbles[`t${i}`]} />
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

/** The loose items still on the table, in a grid of `cols` columns; highlighted while the child counts them. */
export function LooseTable({
  item,
  slots,
  grid,
  packed,
  packing,
  focused,
  bubbles,
  onTap,
  onDrop,
}: Readonly<{
  item: CounterItem;
  slots: number[];
  grid: { cols: number; pitch: number };
  packed: number[];
  packing: boolean;
  focused: boolean;
  bubbles: Bubbles;
  onTap: (slot: number) => void;
  onDrop: (slot: number, x: number, y: number) => void;
}>) {
  return (
    <View style={[styles.table, focused ? styles.focus : null]}>
      {!packing && slots.length > 0 ? <Text style={partStyles.head}>Left over</Text> : null}
      <View style={[styles.loose, { width: grid.cols * grid.pitch }]}>
        {slots.map((slot) => (
          <LooseSlot
            key={`slot-${slot}`}
            item={item}
            pitch={grid.pitch}
            size={grid.pitch - 4}
            packed={packed.includes(slot)}
            packing={packing}
            bubble={bubbles[`o${slot}`]}
            onTap={() => onTap(slot)}
            onDrop={(x, y) => onDrop(slot, x, y)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { alignItems: "center", justifyContent: "center" },
  pressed: { transform: [{ scale: 0.97 }] },
  shelf: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    alignSelf: "stretch",
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.atCream,
    borderWidth: 2,
    borderColor: colors.atMintDeep,
  },
  shelfCrates: { flexDirection: "row", flexWrap: "wrap", gap: 6, flex: 1 },
  table: {
    alignItems: "center",
    gap: 4,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "transparent",
    padding: 4,
  },
  focus: {
    borderColor: colors.atYellow,
    backgroundColor: "rgba(255,229,138,0.25)",
  },
  loose: { flexDirection: "row", flexWrap: "wrap" },
});
