import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { FadeIn } from "react-native-reanimated";
import { SOLVED_HANDOFF_MS } from "@/features/play/games/shared/timing";

import { sfx } from "@/services/audio";
import { narration } from "@/services/voice/narration";
import type { NumberTrackProps } from "@/types/domain";
import { colors } from "@/theme";

import { Prompt, TARGET, partStyles } from "../place-value/parts";
import { Lockable } from "@/features/play/games/shared/playLock";
import { useScheduler } from "@/features/play/games/shared/hooks/useScheduler";
import { useCalmMotion } from "@/hooks/useCalm";

import { useMeasuredSize } from "@/features/play/games/shared/hooks/useMeasuredSize";
import { Stone } from "./Stone";
import { STONES, choicesFor, shownBefore, trackIntro, trackNumbers, trackPrompt } from "./trackLogic";
import { useCountAloud } from "./useCountAloud";

const SILENT_COUNT_STEP_MS = 1200;
const DRAFT_VERSION = 1;

export default function Grade2NumberTrack({ level, grade = 2, from, gaps, step = -1, waiting = false, onStruggle, onAttempt, onSolved, draft, onDraft }: Readonly<NumberTrackProps>) {
  const schedule = useScheduler();
  const reduced = useCalmMotion();
  const numbers = useMemo(() => trackNumbers(from, step), [from, step]);
  const missing = useMemo(() => numbers.filter((n) => gaps.includes(n)), [numbers, gaps]);
  const [filled, setFilled] = useState<number[]>(() =>
    draft?.version === DRAFT_VERSION ? (draft.picked ?? []).filter((n) => missing.includes(n)) : [],
  );
  const [misses, setMisses] = useState(draft?.version === DRAFT_VERSION ? draft.misses : 0);
  const [missesHere, setMissesHere] = useState(0);
  const [hops, setHops] = useState<Partial<Record<number, { n: number; delayMs: number }>>>({});
  const { size, onLayout } = useMeasuredSize();
  const doneRef = useRef(false);

  const next = missing.find((n) => !filled.includes(n));
  const solved = next === undefined;

  useEffect(() => {
    onDraft?.({ version: DRAFT_VERSION, misses, picked: filled });
  }, [onDraft, misses, filled]);

  const hop = (n: number, delayMs = 0) =>
    setHops((prev) => ({ ...prev, [n]: { n: (prev[n]?.n ?? 0) + 1, delayMs } }));

  const { stop: stopCounting, countAloud: followAloud } = useCountAloud(schedule);

  /** Counts the stones aloud, lighting each as Brijo says it; with voice off the stones light on a timer instead. */
  const countAloud = (run: number[], then: () => void) => {
    stopCounting();
    if (!narration.isVoiceOn() || run.length === 0) {
      run.forEach((n, i) => hop(n, i * SILENT_COUNT_STEP_MS));
      schedule(then, run.length * SILENT_COUNT_STEP_MS);
      return;
    }
    followAloud(run, (i) => hop(run[i]), then);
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
                  return (
                    <Stone
                      key={n}
                      n={n}
                      place={index + 1}
                      before={shownBefore(numbers, index, missing, filled)}
                      intro={index === 0 ? trackIntro(from, step) : undefined}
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
              <Lockable key={next} entering={FadeIn.duration(220)} style={partStyles.choices}>
                {choices.map((c) => (
                  <Pressable key={c} onPress={() => pick(c)} accessibilityRole="button" accessibilityLabel={String(c)} style={partStyles.choice}>
                    <Text style={partStyles.choiceText}>{c}</Text>
                  </Pressable>
                ))}
              </Lockable>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 12 },
  track: { gap: 10, padding: 10, borderRadius: 24, backgroundColor: colors.atCream, borderWidth: 3, borderColor: colors.atMintDeep },
  row: { flexDirection: "row", gap: 10 },
  actions: { minHeight: TARGET, alignItems: "center", justifyContent: "center" },
});
