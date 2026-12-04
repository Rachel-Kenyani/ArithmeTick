import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { COUNT_STEP_MS, SOLVED_HANDOFF_MS } from "@/features/play/games/shared/timing";
import { sfx } from "@/services/audio";
import type { PlaceValueProps } from "@/types/domain";

import { useMeasuredSize } from "@/features/play/games/shared/hooks/useMeasuredSize";
import { useScheduler } from "@/features/play/games/shared/hooks/useScheduler";
import { Equation, Prompt, TARGET } from "./parts";
import { Basket, CountChoices, CrateShelf, LooseTable, Summary } from "./TakeFromTensParts";
import { claimGive, clipFor, firstStep, looseCellFor, needsOpening, promptFor, type Step } from "./takeFromTensLogic";
import { useCountBubbles } from "./useCountBubbles";
import { useShortCount } from "./useShortCount";

const DRAFT_VERSION = 1;

export default function TakeFromTens({ level, a, b, item = "orange", waiting = false, onStruggle, onAttempt, onSolved, draft, onDraft }: Readonly<PlaceValueProps>) {
  const schedule = useScheduler();
  const answer = a - b;
  const cratesToGive = Math.floor(b / 10);
  const onesToGive = b % 10;
  const [full, setFull] = useState(Math.floor(a / 10));
  const [loose, setLoose] = useState(a % 10);
  const [cratesGiven, setCratesGiven] = useState(0);
  const [onesGiven, setOnesGiven] = useState(0);
  const [step, setStep] = useState<Step>(() => firstStep(a, b));
  const [misses, setMisses] = useState(draft?.version === DRAFT_VERSION ? draft.misses : 0);
  const { bubbles, show: showBubbles, showOne } = useCountBubbles();
  const { size, onLayout } = useMeasuredSize();
  const shortCounted = useShortCount(step === "open" && !waiting, loose, showOne, schedule);
  const doneRef = useRef(false);
  const cratesGivenRef = useRef(0);
  const onesGivenRef = useRef(0);
  const openedRef = useRef(false);

  useEffect(() => {
    onDraft?.({ version: DRAFT_VERSION, misses });
  }, [onDraft, misses]);

  const afterCrates = () => setStep(needsOpening(loose, onesToGive) ? "open" : "giveOnes");

  const giveCrate = () => {
    if (step !== "giveCrates" || waiting || !claimGive(cratesGivenRef, cratesToGive)) return;
    sfx.pickup();
    const now = cratesGivenRef.current;
    setCratesGiven(now);
    setFull((f) => f - 1);
    if (now === cratesToGive) schedule(afterCrates, 500);
  };

  useEffect(() => {
    if (step !== "open" || waiting || !shortCounted || openedRef.current) return;
    openedRef.current = true;
    const timer = setTimeout(() => {
      sfx.bundle();
      setFull((f) => f - 1);
      setLoose((l) => l + 10);
      schedule(() => setStep("giveOnes"), 500);
    }, 300);
    return () => {
      clearTimeout(timer);
      openedRef.current = false;
    };
  }, [step, waiting, shortCounted, schedule]);

  const giveOne = () => {
    if (step !== "giveOnes" || waiting || !claimGive(onesGivenRef, onesToGive)) return;
    sfx.snap(onesGivenRef.current - 1);
    const now = onesGivenRef.current;
    setOnesGiven(now);
    setLoose((l) => l - 1);
    if (now === onesToGive) {
      sfx.groupPulse();
      schedule(() => setStep("tens"), 700);
    }
  };

  const countAloud = (what: "tens" | "ones") => {
    const keys = Array.from({ length: what === "tens" ? full : loose }, (_, i) => `${what === "tens" ? "full" : "loose"}-${i}`);
    showBubbles(keys, COUNT_STEP_MS);
    keys.forEach((_, i) => schedule(() => sfx.snap(i), i * COUNT_STEP_MS));
    return keys.length * COUNT_STEP_MS;
  };

  const pick = (n: number) => {
    if (doneRef.current || (step !== "tens" && step !== "ones")) return;
    const target = step === "tens" ? full : loose;
    const correct = n === target;
    onAttempt?.({ target, answer: n, correct });
    if (!correct) {
      setMisses((m) => m + 1);
      sfx.nudge();
      schedule(onStruggle, countAloud(step));
      return;
    }
    sfx.groupPulse();
    if (step === "tens") {
      setStep("ones");
      return;
    }
    doneRef.current = true;
    setStep("solved");
    schedule(() => sfx.solved(), 300);
    schedule(onSolved, SOLVED_HANDOFF_MS);
  };

  const id = `g2-l${String(level ?? 0).padStart(2, "0")}`;
  const testID = `g2-takefromtens-l${level ?? 0}-${a}-${b}`;
  if (!size) return <View style={styles.root} onLayout={onLayout} testID={testID} />;

  return (
    <View style={styles.root} onLayout={onLayout} testID={testID}>
      <Equation op="sub" a={a} b={b} answer={answer} solved={step === "solved"} tensKnown={step === "ones"} />
      <Prompt
        text={promptFor(step, { item, cratesToGive, onesToGive, full, loose, answer })}
        clipId={clipFor(step, id)}
        waiting={waiting}
        silent={step === "solved"}
      />
      <Basket item={item} cratesGiven={cratesGiven} onesGiven={onesGiven} />
      <CrateShelf item={item} full={full} tappable={step === "giveCrates"} focused={step === "tens"} bubbles={bubbles} onGive={giveCrate} />
      <LooseTable
        item={item}
        loose={loose}
        cell={looseCellFor(size, TARGET)}
        seed={a}
        tappable={step === "giveOnes"}
        focused={step === "ones"}
        bubbles={bubbles}
        onGive={giveOne}
      />
      <View style={styles.actions}>
        {step === "tens" || step === "ones" ? <CountChoices key={step} target={step === "tens" ? full : loose} onPick={pick} /> : null}
        {step === "solved" ? <Summary item={item} full={full} loose={loose} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 12 },
  actions: { minHeight: TARGET, alignItems: "center", justifyContent: "center" },
});
