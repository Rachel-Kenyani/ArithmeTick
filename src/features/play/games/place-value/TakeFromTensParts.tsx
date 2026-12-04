import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, ReduceMotion, ZoomIn, ZoomOut } from "react-native-reanimated";

import BasketArt from "@/components/illustrations/BasketArt";
import type { CounterItem } from "@/features/play/components/CounterFace";
import { CountBubble } from "@/features/play/games/shared/components/CountBubble";
import { colors } from "@/theme";

import { around, plural } from "./packTensLogic";
import { answerSummary } from "./takeFromTensLogic";
import { Crate, Loose, TARGET, partStyles, type Bubble } from "./parts";
import { Lockable } from "@/features/play/games/shared/playLock";

const POP = ZoomIn.springify().stiffness(380).damping(20).reduceMotion(ReduceMotion.System);
const OUT = ZoomOut.duration(200).reduceMotion(ReduceMotion.System);

type Bubbles = Partial<Record<string, Bubble>>;

/** Brijo's basket, filling with the crates and loose items the child has handed over. */
export function Basket({ item, cratesGiven, onesGiven }: Readonly<{ item: CounterItem; cratesGiven: number; onesGiven: number }>) {
  return (
    <View style={styles.basket} accessible accessibilityLabel={`${cratesGiven * 10 + onesGiven} in Brijo's basket`}>
      <View style={styles.basketArt}>
        <BasketArt />
      </View>
      <View style={styles.basketItems}>
        {Array.from({ length: cratesGiven }, (_, i) => (
          <Animated.View key={`bc-${i}`} entering={POP}>
            <Crate item={item} cell={6} />
          </Animated.View>
        ))}
        {Array.from({ length: onesGiven }, (_, i) => (
          <Animated.View key={`bo-${i}`} entering={POP}>
            <View>
              <Loose item={item} size={22} />
              <CountBubble key={`b-${i}`} label={i + 1} delayMs={0} size={22} />
            </View>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

/** The shelf of full crates. Tappable (to give one away) only while `tappable`. */
export function CrateShelf({
  item,
  full,
  tappable,
  focused,
  bubbles,
  onGive,
}: Readonly<{ item: CounterItem; full: number; tappable: boolean; focused: boolean; bubbles: Bubbles; onGive: () => void }>) {
  return (
    <View style={[styles.shelf, focused ? styles.focus : null]}>
      <Text style={partStyles.head}>{"Full\ncrates"}</Text>
      <View style={styles.shelfCrates}>
        {Array.from({ length: full }, (_, i) => (
          <Lockable key={`full-${i}`} entering={POP} exiting={OUT}>
            <Pressable
              onPress={onGive}
              disabled={!tappable}
              hitSlop={8}
              accessibilityRole={tappable ? "button" : "image"}
              accessibilityLabel={tappable ? "Full crate. Tap to give it to Brijo" : "Full crate"}
              style={[styles.crateTap, tappable ? styles.tapOn : null]}
            >
              <Crate item={item} cell={9} bubble={bubbles[`full-${i}`]} />
            </Pressable>
          </Lockable>
        ))}
      </View>
    </View>
  );
}

/** The loose items left over. `seed` keeps keys unique per puzzle. Tappable only while `tappable`. */
export function LooseTable({
  item,
  loose,
  cell,
  seed,
  tappable,
  focused,
  bubbles,
  onGive,
}: Readonly<{ item: CounterItem; loose: number; cell: number; seed: number; tappable: boolean; focused: boolean; bubbles: Bubbles; onGive: () => void }>) {
  return (
    <View style={[styles.table, focused ? styles.focus : null]}>
      <Text style={partStyles.head}>Left over</Text>
      <View style={[styles.loose, { width: 5 * (cell + 6) }]}>
        {Array.from({ length: loose }, (_, i) => (
          <Lockable
            key={`loose-${seed}-${i}`}
            entering={POP}
            exiting={OUT}
            style={{ width: cell + 6, height: cell + 6, alignItems: "center", justifyContent: "center" }}
          >
            <Pressable
              onPress={onGive}
              disabled={!tappable}
              hitSlop={Math.max(0, Math.ceil((TARGET - cell) / 2))}
              accessibilityRole={tappable ? "button" : "image"}
              accessibilityLabel={tappable ? `${plural(item, 1)}. Tap to give it to Brijo` : plural(item, 1)}
            >
              <Loose item={item} size={cell} bubble={bubbles[`loose-${i}`]} />
            </Pressable>
          </Lockable>
        ))}
      </View>
    </View>
  );
}

/** The answer buttons: the right number and one either side. */
export function CountChoices({ target, onPick }: Readonly<{ target: number; onPick: (n: number) => void }>) {
  return (
    <Lockable entering={FadeIn.duration(220)} style={partStyles.choices}>
      {around(target).map((n) => (
        <Pressable key={n} onPress={() => onPick(n)} accessibilityRole="button" accessibilityLabel={String(n)} style={partStyles.choice}>
          <Text style={partStyles.choiceText}>{n}</Text>
        </Pressable>
      ))}
    </Lockable>
  );
}

/** What was left, drawn as crates plus loose items. */
export function Summary({ item, full, loose }: Readonly<{ item: CounterItem; full: number; loose: number }>) {
  return (
    <Animated.View entering={FadeIn.duration(220)} style={styles.summary} accessible accessibilityLabel={answerSummary(full, loose, item)}>
      {Array.from({ length: full }, (_, i) => (
        <Crate key={`sc-${i}`} item={item} cell={6} />
      ))}
      <Text style={partStyles.head}>+</Text>
      {Array.from({ length: loose }, (_, i) => (
        <Loose key={`sl-${i}`} item={item} size={22} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  basket: { alignItems: "center", minHeight: 84, marginTop: 18, marginBottom: 14 },
  basketArt: { width: 230, height: 84 },
  basketItems: { position: "absolute", top: 6, left: 0, right: 0, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", columnGap: 6, rowGap: 4, paddingHorizontal: 28 },
  shelf: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    alignSelf: "stretch",
    minHeight: TARGET,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: colors.atCream,
    borderWidth: 2,
    borderColor: colors.atMintDeep,
  },
  shelfCrates: { flexDirection: "row", flexWrap: "wrap", gap: 8, flex: 1 },
  crateTap: { padding: 4, borderRadius: 10, borderWidth: 2, borderColor: "transparent", minHeight: TARGET, justifyContent: "center" },
  tapOn: { borderColor: colors.atTealLight, borderStyle: "dashed" },
  table: { alignItems: "center", gap: 4, borderRadius: 14, borderWidth: 2, borderColor: "transparent", padding: 4 },
  focus: { borderColor: colors.atYellow, backgroundColor: "rgba(255,229,138,0.25)" },
  loose: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  summary: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 6 },
});
