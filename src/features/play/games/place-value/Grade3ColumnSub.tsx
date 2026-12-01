import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { sfx } from "@/services/audio";
import { narration } from "@/services/voice/narration";
import type { ColumnsProps } from "@/types/domain";
import { colors } from "@/theme";

import { COUNT_STEP_MS } from "../ten-frame/constants";
import { useScheduler } from "../ten-frame/hooks/useScheduler";
import ColumnSum, { FLY_MS, type Flight } from "./ColumnSum";
import { CountCap } from "./CountingFrames";
import { groupsLayout } from "./CountingGroups";
import type { Place } from "./PlaceValueChart";
import { Prompt, ReplayOrNext, TARGET, partStyles } from "./parts";
import { choicesFor, digitsOf } from "./columnsLogic";
import { sameSize } from "./packTensLogic";
import { columnTakeAway, firstSubStep, needsBorrow, nextSubStep, rewrittenTop, subClip, subFocus, subPrompt, subWritten, type SubStep } from "./subColumnsLogic";

const DRAFT_VERSION = 1;
const SOLVED_HANDOFF_MS = 1600;
const CROSS_MS = 700;
const LEND_MS = 1200;

type BorrowPhase = "start" | "crossed" | "flying" | "landed";
const PER_ROW = 5;
/** Three rows of the smallest bottle tops (22) with their gaps, plus the tray's padding and border. */
const TRAY_MIN_HEIGHT = 3 * 22 * 1.12 + 2 * 8 + 4;

export default function Grade3ColumnSub({ level = 0, a, b, waiting = false, onStruggle, onAttempt, onSolved, draft, onDraft }: Readonly<ColumnsProps>) {
  const schedule = useScheduler();
  const [step, setStep] = useState<SubStep>(() => firstSubStep(a, b));
  const [misses, setMisses] = useState(draft?.version === DRAFT_VERSION ? draft.misses : 0);
  const [taken, setTaken] = useState<number[]>([]);
  const [marks, setMarks] = useState<Partial<Record<number, number>>>({});
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [borrowPhase, setBorrowPhase] = useState<BorrowPhase>("start");
  const [replays, setReplays] = useState(0);
  const doneRef = useRef(false);

  useEffect(() => {
    onDraft?.({ version: DRAFT_VERSION, misses });
  }, [onDraft, misses]);

  const borrowing = step === "borrowTens" || step === "borrowHundreds";

  useEffect(() => {
    if (!borrowing || waiting) return;
    const timers = [
      setTimeout(() => {
        sfx.nudge();
        setBorrowPhase("crossed");
      }, CROSS_MS),
      setTimeout(() => {
        sfx.bundle();
        setBorrowPhase("flying");
      }, LEND_MS),
      setTimeout(() => {
        sfx.snap(0);
        setBorrowPhase("landed");
      }, LEND_MS + FLY_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [borrowing, waiting, replays]);

  const replayBorrow = () => {
    setBorrowPhase("start");
    setReplays((n) => n + 1);
    narration.prompt(subPrompt(step, a, b), subClip(step, 3, level));
  };

  const finishBorrow = () => {
    setBorrowPhase("start");
    setStep(nextSubStep(step, a, b));
  };

  const place = subFocus(step);
  const { from, take } = place ? columnTakeAway(place, a, b) : { from: 0, take: 0 };
  const original = place ? digitsOf(a)[place] : 0;
  const borrowedIn = place === "ones" ? needsBorrow("ones", a, b) : place === "tens" && needsBorrow("tens", a, b);
  const left = from - take;
  const allTaken = taken.length >= take;
  const answering = !borrowing && step !== "solved" && allTaken;
  const choices = useMemo(() => choicesFor(left), [left]);
  const layout = size && from > 0 ? groupsLayout(size, [from]) : { cell: 30, stacked: true };

  const takeAway = (index: number) => {
    if (waiting || borrowing || allTaken || taken.includes(index)) return;
    sfx.snap(taken.length);
    narration.number(taken.length + 1);
    setTaken((prev) => [...prev, index]);
  };

  const countLeft = () => {
    const rest = Array.from({ length: from }, (_, i) => i).filter((i) => !taken.includes(i));
    setMarks({});
    rest.forEach((index, k) => {
      schedule(() => {
        sfx.snap(k);
        narration.number(k + 1);
        setMarks((prev) => ({ ...prev, [index]: k + 1 }));
      }, (k + 1) * COUNT_STEP_MS);
    });
    return (rest.length + 1) * COUNT_STEP_MS;
  };

  const pick = (n: number) => {
    if (doneRef.current || waiting || !answering) return;
    const correct = n === left;
    onAttempt?.({ target: left, answer: n, correct });
    if (!correct) {
      setMisses((m) => m + 1);
      sfx.nudge();
      schedule(onStruggle, countLeft());
      return;
    }
    sfx.groupPulse();
    setTaken([]);
    setMarks({});
    const next = nextSubStep(step, a, b);
    setStep(next);
    if (next === "solved") {
      doneRef.current = true;
      schedule(() => sfx.solved(), 300);
      schedule(onSolved, SOLVED_HANDOFF_MS);
    }
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (sameSize(prev, width, height) ? prev : { w: width, h: height }));
  };

  const caps = Array.from({ length: from }, (_, i) => i);
  const gap = Math.max(2, Math.round(layout.cell * 0.12));
  const across = Math.min(from, PER_ROW);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.root} bounces={false} showsVerticalScrollIndicator={false} testID={`g3-columnsub-l${level}-${a}-${b}`}>
      <ColumnSum op="sub" a={a} b={b} carried={{}} {...borrowView(step, borrowPhase, a, b)} answer={subWritten(step, a, b)} focus={place} solved={step === "solved"} />

      <Prompt text={subPrompt(step, a, b)} clipId={subClip(step, 3, level)} waiting={waiting} silent={step === "solved"} />

      <View style={styles.trayRoom} onLayout={onLayout}>
        {size && place && from > 0 ? (
          <View key={step} style={styles.group} accessibilityLabel={`${from} bottle tops. Take away ${take}. Taken ${taken.length}`}>
            <View style={[styles.caps, { gap, width: across * layout.cell + (across - 1) * gap }]}>
              {caps.map((i) => (
                <CountCap key={`${place}-cap-${i}`} mark={marks[i]} taken={taken.includes(i)} palette={borrowedIn && i >= original ? "gold" : "teal"} cell={layout.cell} onTap={() => takeAway(i)} />
              ))}
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        {borrowing && borrowPhase === "landed" ? <ReplayOrNext onReplay={replayBorrow} onNext={finishBorrow} /> : null}
        {answering ? (
          <Animated.View key={step} entering={FadeIn.duration(220)} style={partStyles.choices}>
            {choices.map((n) => (
              <Pressable key={n} onPress={() => pick(n)} accessibilityRole="button" accessibilityLabel={String(n)} style={partStyles.choice}>
                <Text style={partStyles.choiceText}>{n}</Text>
              </Pressable>
            ))}
          </Animated.View>
        ) : null}
      </View>
    </ScrollView>
  );
}

function borrowView(step: SubStep, phase: BorrowPhase, a: number, b: number): { rewritten: Partial<Record<Place, number>>; flight: Flight | null } {
  const full = rewrittenTop(step, a, b);
  if (step !== "borrowTens" && step !== "borrowHundreds") return { rewritten: full, flight: null };
  const lender: Place = step === "borrowTens" ? "tens" : "hundreds";
  const receiver: Place = step === "borrowTens" ? "ones" : "tens";
  const before = step === "borrowTens" ? {} : rewrittenTop("ones", a, b);
  if (phase === "start") return { rewritten: before, flight: null };
  if (phase === "landed") return { rewritten: full, flight: null };
  return {
    rewritten: { ...before, [lender]: full[lender] },
    flight: phase === "flying" ? { key: `borrow-${receiver}`, from: lender, fromRow: "carry", to: receiver, label: "1" } : null,
  };
}

const styles = StyleSheet.create({
  scroll: { flex: 1, alignSelf: "stretch" },
  root: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 10 },
  // Room for three rows of the smallest bottle tops, so on a short phone they never spill over the text: the game
  // scrolls a little instead.
  trayRoom: { flex: 1, minHeight: TRAY_MIN_HEIGHT, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
  group: { padding: 8, borderRadius: 14, backgroundColor: colors.atCream, borderWidth: 2, borderColor: colors.atMintDeep },
  caps: { flexDirection: "row", flexWrap: "wrap" },
  actions: { minHeight: TARGET, alignItems: "center", justifyContent: "center" },
});
