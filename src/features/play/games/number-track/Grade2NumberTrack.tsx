import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { FadeIn, ReduceMotion, ZoomIn, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { sfx } from "@/services/audio";
import { narration } from "@/services/voice/narration";
import type { NumberTrackProps } from "@/types/domain";
import { colors, fonts } from "@/theme";

import { Prompt, TARGET, partStyles } from "../place-value/parts";
import { useScheduler } from "../ten-frame/hooks/useScheduler";
import { keyframes } from "../ten-frame/utils/motion";
import { useCalmMotion } from "@/hooks/useCalm";

import { followCount } from "./followCount";

const STONES = 10;
const COUNT_STEP_MS = 1200;
const DRAFT_VERSION = 1;
const SOLVED_HANDOFF_MS = 1400;
const MAX_SILENT_MS = 3000;
const POP = ZoomIn.springify().stiffness(380).damping(20).reduceMotion(ReduceMotion.System);

export function choicesFor(answer: number, step: number): number[] {
  if (Math.abs(step) === 1) return [answer + 2, answer, answer - 1];
  return [answer + step, answer, answer + 1];
}

export function trackPrompt(from: number, step: number, solved: boolean, started: boolean): string {
  if (solved) return step === -1 ? `You counted back from ${from}!` : "You counted in tens!";
  if (started) return "What number comes next?";
  return step === -1 ? `Count back from ${from}. Which number is missing?` : "Count on in tens. Which number is missing?";
}

export default function Grade2NumberTrack({ level, grade = 2, from, gaps, step = -1, waiting = false, onStruggle, onAttempt, onSolved, draft, onDraft }: Readonly<NumberTrackProps>) {
  const schedule = useScheduler();
  const reduced = useCalmMotion();
  const numbers = useMemo(() => Array.from({ length: STONES }, (_, i) => from + i * step), [from, step]);
  const missing = useMemo(() => numbers.filter((n) => gaps.includes(n)), [numbers, gaps]);
  const [filled, setFilled] = useState<number[]>(() =>
    draft?.version === DRAFT_VERSION ? (draft.picked ?? []).filter((n) => missing.includes(n)) : [],
  );
  const [misses, setMisses] = useState(draft?.version === DRAFT_VERSION ? draft.misses : 0);
  const [missesHere, setMissesHere] = useState(0);
  const [hops, setHops] = useState<Partial<Record<number, { n: number; delayMs: number }>>>({});
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const doneRef = useRef(false);

  const next = missing.find((n) => !filled.includes(n));
  const solved = next === undefined;

  useEffect(() => {
    onDraft?.({ version: DRAFT_VERSION, misses, picked: filled });
  }, [onDraft, misses, filled]);

  const hop = (n: number, delayMs = 0) =>
    setHops((prev) => ({ ...prev, [n]: { n: (prev[n]?.n ?? 0) + 1, delayMs } }));

  const stopFollowing = useRef<(() => void) | null>(null);
  useEffect(() => () => stopFollowing.current?.(), []);

  /**
   * Counts the stones aloud, lighting each one as Brijo says its number (she waits for each clip to finish, so a fixed
   * timer drifted out of step with her). With voice off the stones light on a timer instead.
   */
  const countAloud = (run: number[], then: () => void) => {
    stopFollowing.current?.();
    if (!narration.isVoiceOn() || run.length === 0) {
      run.forEach((n, i) => hop(n, i * COUNT_STEP_MS));
      schedule(then, run.length * COUNT_STEP_MS);
      return;
    }
    const follower = followCount(
      run,
      narration.subscribe,
      (i) => hop(run[i]),
      () => {
        stopFollowing.current = null;
        then();
      },
    );
    stopFollowing.current = follower.stop;
    // If no word is ever reported (no recording and no phone voice), still carry on.
    schedule(() => {
      if (!follower.hasBegun()) follower.finish();
    }, MAX_SILENT_MS);
    narration.count(run);
  };

  const pick = (n: number) => {
    if (next === undefined || doneRef.current || waiting) return;
    const correct = n === next;
    onAttempt?.({ target: next, answer: n, correct });
    if (!correct) {
      setMisses((m) => m + 1);
      setMissesHere((m) => m + 1);
      sfx.nudge();
      countAloud(numbers.slice(0, numbers.indexOf(next)), onStruggle);
      return;
    }
    sfx.snap(STONES - 1 - numbers.indexOf(n));
    setMissesHere(0);
    const nowFilled = [...filled, n];
    setFilled(nowFilled);
    if (nowFilled.length < missing.length) return;
    doneRef.current = true;
    countAloud(numbers, () => {
      sfx.solved();
      schedule(onSolved, SOLVED_HANDOFF_MS);
    });
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (prev && Math.abs(prev.w - width) < 1 && Math.abs(prev.h - height) < 1 ? prev : { w: width, h: height }));
  };
  const stone = size ? Math.floor(Math.max(TARGET, Math.min(72, (size.w - 24 - 4 * 10) / 5, (size.h - 260) / 2.6))) : 56;
  const choices = next === undefined ? [] : choicesFor(next, step);

  const prompt = trackPrompt(from, step, solved, filled.length > 0);
  const promptClip = filled.length ? "nt-next" : `g${grade}-l${String(level ?? 0).padStart(2, "0")}-missing`;

  return (
    <View style={styles.root} onLayout={onLayout} testID={`g${grade}-numbertrack-l${level ?? 0}-${from}`}>
      {size ? (
        <>
          <Prompt text={prompt} clipId={promptClip} waiting={waiting} silent={solved} />

          <View style={styles.track}>
            {[0, 1].map((row) => (
              <View key={row} style={styles.row}>
                {numbers.slice(row * 5, row * 5 + 5).map((n, k) => {
                  const gap = missing.includes(n) && !filled.includes(n);
                  const index = row * 5 + k;
                  const before = numbers[index - 1];
                  const beforeShown = before !== undefined && !(missing.includes(before) && !filled.includes(before)) ? before : undefined;
                  return (
                    <Stone
                      key={n}
                      n={n}
                      place={index + 1}
                      before={beforeShown}
                      intro={index === 0 ? (step === -1 ? `Counting back from ${from}` : `Counting in ${step}s from ${from}`) : undefined}
                      size={stone}
                      gap={gap}
                      active={n === next}
                      justFilled={filled.includes(n)}
                      hint={missesHere >= 2 && n === next}
                      solved={solved}
                      hop={hops[n]}
                      reduced={reduced}
                    />
                  );
                })}
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            {next !== undefined ? (
              <Animated.View key={next} entering={FadeIn.duration(220)} style={partStyles.choices}>
                {choices.map((c) => (
                  <Pressable key={c} onPress={() => pick(c)} accessibilityRole="button" accessibilityLabel={String(c)} style={partStyles.choice}>
                    <Text style={partStyles.choiceText}>{c}</Text>
                  </Pressable>
                ))}
              </Animated.View>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

function Stone({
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

  let label = String(n);
  if (gap) {
    const where = before === undefined ? `stone ${place}` : `after ${before}`;
    label = active ? `Missing number ${where}. Fill this one` : `Missing number ${where}`;
  }
  if (intro) label = `${intro}. ${label}`;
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
      accessibilityLabel={label}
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
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 12 },
  track: { gap: 10, padding: 10, borderRadius: 24, backgroundColor: colors.atCream, borderWidth: 3, borderColor: colors.atMintDeep },
  row: { flexDirection: "row", gap: 10 },
  stone: { alignItems: "center", justifyContent: "center", backgroundColor: colors.white, borderWidth: 3, borderColor: "rgba(0,79,74,0.2)" },
  gap: { backgroundColor: colors.atMint, borderStyle: "dashed", borderColor: "rgba(0,111,104,0.55)" },
  active: { borderColor: colors.atYellow, borderStyle: "solid", borderWidth: 4, backgroundColor: colors.atYellowSoft },
  filled: { borderColor: colors.atTeal, backgroundColor: colors.atGlow },
  win: { borderColor: "#E0A800" },
  num: { fontFamily: fonts.displayBold, color: colors.atInk },
  ask: { color: colors.atTeal },
  ghost: { opacity: 0.35 },
  actions: { minHeight: TARGET, alignItems: "center", justifyContent: "center" },
});
