import { useEffect, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import CounterFace, { type CounterItem } from "@/features/play/components/CounterFace";
import SpokenText from "@/components/ui/SpokenText";
import { ArrowRightIcon, CheckIcon, ReplayIcon, SpeechIcon } from "@/components/ui/icons";
import { narration } from "@/services/voice/narration";
import type { PlaceValuePuzzle } from "@/types/domain";
import { colors, fonts } from "@/theme";

import { CountBubble } from "@/features/play/games/shared/components/CountBubble";
import { NumberTile } from "@/features/play/games/shared/components/NumberTile";
import { WhiteTenFrame } from "@/features/play/games/shared/components/WhiteTenFrame";

import { answerShown } from "./takeFromTensLogic";

export const TARGET = 48;

export interface Bubble {
  label: number;
  delayMs: number;
  n: number;
}

export function Crate({
  item,
  cell,
  filled = 10,
  bubble,
  glow,
  countLast,
  countAt,
}: Readonly<{
  item: CounterItem;
  cell: number;
  filled?: number;
  bubble?: Bubble;
  glow?: boolean;
  countLast?: boolean;
  countAt?: (slot: number) => Bubble | undefined;
}>) {
  return (
    <WhiteTenFrame
      cell={cell}
      gap={Math.max(1, Math.round(cell * 0.12))}
      pad={Math.max(2, Math.round(cell * 0.18))}
      win={filled === 10}
      style={glow ? styles.glow : null}
      renderSlot={(slot) => {
        const at = countAt?.(slot);
        return (
          <>
            {slot < filled ? <CounterFace item={item} palette="teal" size={cell * 0.92} /> : null}
            {countLast && slot === filled - 1 ? <CountBubble key={filled} label={filled} delayMs={0} size={cell} /> : null}
            {at ? <CountBubble key={at.n} label={at.label} delayMs={at.delayMs} size={cell} /> : null}
          </>
        );
      }}
    >
      {bubble ? <CountBubble key={bubble.n} label={bubble.label} delayMs={bubble.delayMs} size={cell * 5} /> : null}
    </WhiteTenFrame>
  );
}

export function Loose({ item, size, fresh, bubble }: Readonly<{ item: CounterItem; size: number; fresh?: boolean; bubble?: Bubble }>) {
  return (
    <View style={[{ width: size, height: size, borderRadius: size }, fresh ? styles.fresh : null]}>
      <CounterFace item={item} palette={fresh ? "purple" : "teal"} size={size * 0.9} />
      {bubble ? <CountBubble key={bubble.n} label={bubble.label} delayMs={bubble.delayMs} size={size} /> : null}
    </View>
  );
}

export function Prompt({ text, clipId, waiting, silent }: Readonly<{ text: string; clipId: string; waiting?: boolean; silent?: boolean }>) {
  useEffect(() => {
    if (waiting || silent) return;
    narration.prompt(text, clipId);
  }, [text, clipId, waiting, silent]);
  useEffect(() => () => narration.stop(), []);
  const voiceOn = useSyncExternalStore(narration.subscribeVoice, narration.isVoiceOn);
  return (
    <View style={[partStyles.pill, voiceOn || silent ? null : styles.pillWithListen]} accessibilityLiveRegion="polite">
      <SpokenText text={text} style={[partStyles.pillText, styles.pillTextFlex]} />
      {voiceOn || silent ? null : (
        <Pressable
          onPress={() => narration.replay(text, clipId)}
          accessibilityRole="button"
          accessibilityLabel="Hear it"
          hitSlop={8}
          style={({ pressed }) => [styles.listen, pressed ? styles.listenPressed : null]}
        >
          <SpeechIcon size={20} strokeWidth={2.4} color={colors.white} />
          <Text style={styles.listenText}>Hear it</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Equation({
  op,
  a,
  b,
  answer,
  solved,
  tensKnown = false,
}: Readonly<{
  op: Exclude<PlaceValuePuzzle["op"], "build">;
  a: number;
  b: number;
  answer: number;
  solved: boolean;
  /** The child has counted the full crates left, so the answer's tens digit is filled in before its ones. */
  tensKnown?: boolean;
}>) {
  const tile = 46;
  const font = 24;
  const sign = (s: string) => <Text style={styles.op}>{s}</Text>;
  const shown = answerShown(answer, solved, tensKnown);
  return (
    <View
      style={[styles.strip, solved ? styles.stripWin : null]}
      accessible
      accessibilityLabel={`${a} ${op === "add" ? "plus" : "take away"} ${b} equals ${shown === "?" ? "what" : shown}`}
    >
      <NumberTile value={a} tone="total" size={tile} fontSize={font} />
      {sign(op === "add" ? "+" : "−")}
      <NumberTile value={b} tone="five" size={tile} fontSize={font} />
      {sign("=")}
      <NumberTile value={shown} tone={solved ? "win" : "ask"} size={tile} fontSize={font} />
    </View>
  );
}

/** A tick in the corner of a hole or plate that has its share, so "full" is shown by more than a border colour. */
export function FullBadge() {
  return (
    <View style={badgeStyles.badge} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <CheckIcon size={16} strokeWidth={3.2} color={colors.white} />
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  badge: {
    position: "absolute",
    top: -10,
    right: -10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.atTeal,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
});

export const partStyles = StyleSheet.create({
  pill: {
    backgroundColor: colors.white,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: colors.atYellow,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  pillText: { fontFamily: fonts.textSemiBold, fontSize: 20, color: colors.atInk, textAlign: "center" },
  head: { fontFamily: fonts.textBold, fontSize: 16, color: colors.atTeal },
  choices: { flexDirection: "row", gap: 12 },
  choice: {
    minWidth: 72,
    minHeight: TARGET,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.atTealLight,
    alignItems: "center",
    justifyContent: "center",
  },
  choiceText: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.atTeal },
});

const styles = StyleSheet.create({
  pillWithListen: { flexDirection: "row", alignItems: "center", gap: 10, paddingRight: 6 },
  pillTextFlex: { flexShrink: 1 },
  listen: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.atTeal,
  },
  listenText: { color: colors.white, fontFamily: fonts.textBold, fontSize: 15 },
  listenPressed: { transform: [{ scale: 0.94 }] },
  glow: { shadowColor: colors.atYellow, shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  fresh: { backgroundColor: colors.atPurpleLight },
  strip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: colors.atMintDeep,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  stripWin: { borderColor: "#E0A800", backgroundColor: colors.atCream },
  op: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.atInk },
  word: { fontFamily: fonts.textBold, fontSize: 18, color: colors.atInk },
  replayRow: { flexDirection: "row", gap: 12 },
  replay: { flexDirection: "row", gap: 6, paddingHorizontal: 16 },
  replayText: { fontFamily: fonts.textBold, fontSize: 18, color: colors.atTeal },
  next: { flexDirection: "row", gap: 6, paddingHorizontal: 22, backgroundColor: colors.atTeal, borderColor: colors.atTeal },
  nextText: { fontFamily: fonts.textBold, fontSize: 20, color: colors.white },
});

export function ReplayOrNext({ onReplay, onNext }: Readonly<{ onReplay: () => void; onNext: () => void }>) {
  return (
    <View style={styles.replayRow}>
      <Pressable onPress={onReplay} accessibilityRole="button" accessibilityLabel="Show me again" style={[partStyles.choice, styles.replay]}>
        <ReplayIcon size={26} color={colors.atTeal} strokeWidth={2.6} />
        <Text style={styles.replayText}>Again</Text>
      </Pressable>
      <Pressable onPress={onNext} accessibilityRole="button" accessibilityLabel="Next" style={[partStyles.choice, styles.next]}>
        <Text style={styles.nextText}>Next</Text>
        <ArrowRightIcon size={28} color={colors.white} strokeWidth={2.8} />
      </Pressable>
    </View>
  );
}
