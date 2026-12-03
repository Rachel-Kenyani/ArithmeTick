import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { sfx } from "@/services/audio";
import { COUNT_STEP_MS, SOLVED_HANDOFF_MS } from "@/features/play/games/shared/timing";
import type { GradeModuleProps } from "@/types/domain";

import { useMeasuredSize } from "@/features/play/games/shared/hooks/useMeasuredSize";
import { useScheduler } from "@/features/play/games/shared/hooks/useScheduler";
import PlaceValueChart from "./PlaceValueChart";
import { Prompt, type Bubble } from "./parts";
import { clipFor, gridFor, itemWord, promptFor, slotsOnTable, type Step } from "./packTensLogic";
import { Choices, CrateShelf, LooseTable, PackCrate } from "./PackTensParts";
import { usePackCrate } from "./usePackCrate";

const DRAFT_VERSION = 1;

export default function PackTens({
  level,
  a,
  item = "tomato",
  palActive,
  waiting = false,
  onStruggle,
  onAttempt,
  onSolved,
  draft,
  onDraft,
}: Readonly<GradeModuleProps & { a: number }>) {
  const schedule = useScheduler();
  const tensAnswer = Math.floor(a / 10);
  const onesAnswer = a % 10;

  const [step, setStep] = useState<Step>("pack");
  const [misses, setMisses] = useState(
    draft?.version === DRAFT_VERSION ? draft.misses : 0,
  );
  const [bubbles, setBubbles] = useState<Partial<Record<string, Bubble>>>({});
  const { size, onLayout } = useMeasuredSize();
  const doneRef = useRef(false);

  const startCounting = useCallback(() => setStep("tens"), []);
  const { packed, inCrate, shelf, handFilled, frameRef, pack, dropOnCrate, autoFill } = usePackCrate(
    a,
    step,
    waiting,
    schedule,
    startCounting,
  );

  useEffect(() => {
    onDraft?.({ version: DRAFT_VERSION, misses });
  }, [onDraft, misses]);

  const countAloud = (what: "tens" | "ones") => {
    const keys =
      what === "tens"
        ? Array.from({ length: shelf }, (_, i) => `t${i}`)
        : slotsOnTable(a, "ones", shelf).map((i) => `o${i}`);
    setBubbles((prev) => {
      const next = { ...prev };
      keys.forEach((k, i) => {
        next[k] = {
          label: i + 1,
          delayMs: i * COUNT_STEP_MS,
          n: (prev[k]?.n ?? 0) + 1,
        };
      });
      return next;
    });
    keys.forEach((_, i) => schedule(() => sfx.snap(i), i * COUNT_STEP_MS));
    return keys.length * COUNT_STEP_MS;
  };

  const finish = () => {
    doneRef.current = true;
    setStep("solved");
    schedule(() => sfx.solved(), 300);
    schedule(onSolved, SOLVED_HANDOFF_MS);
  };

  const answer = (n: number) => {
    if (doneRef.current || (step !== "tens" && step !== "ones")) return;
    const target = step === "tens" ? tensAnswer : onesAnswer;
    const correct = n === target;
    onAttempt?.({ target, answer: n, correct });
    if (!correct) {
      setMisses((m) => m + 1);
      sfx.nudge();
      schedule(onStruggle, countAloud(step));
      return;
    }
    sfx.groupPulse();
    if (step === "tens") setStep("ones");
    else finish();
  };

  const crateCell = size ? Math.floor(Math.min(36, (size.w - 60) / 6)) : 30;
  const grid = useMemo(() => gridFor(size, 10, crateCell), [size, crateCell]);
  const prompt = promptFor(step, handFilled, tensAnswer, onesAnswer, a);
  const asking = step === "tens" || step === "ones";

  const testID = `g2-pack-l${level ?? 0}-${a}`;
  if (!size)
    return <View style={styles.root} onLayout={onLayout} testID={testID} />;

  return (
    <View style={styles.root} onLayout={onLayout} testID={testID}>
      <PlaceValueChart
        total={a}
        places={["tens", "ones"]}
        digits={{
          tens: step === "ones" || step === "solved" ? tensAnswer : undefined,
          ones: step === "solved" ? onesAnswer : undefined,
        }}
        solved={step === "solved"}
      />

      <Prompt
        text={prompt.replaceAll("tomato", itemWord(item))}
        clipId={clipFor(step, handFilled)}
        waiting={waiting}
        silent={step === "solved"}
      />

      <CrateShelf item={item} count={shelf} focused={step === "tens"} bubbles={bubbles} />

      {step === "pack" ? (
        <View ref={frameRef} collapsable={false}>
          <PackCrate
            item={item}
            cell={crateCell}
            inCrate={inCrate}
            handFilled={handFilled}
            glow={handFilled || !!palActive}
            onPress={autoFill}
          />
        </View>
      ) : null}

      <LooseTable
        item={item}
        slots={slotsOnTable(a, step, shelf)}
        grid={grid}
        packed={packed}
        packing={step === "pack"}
        focused={step === "ones"}
        bubbles={bubbles}
        onTap={pack}
        onDrop={dropOnCrate}
      />

      {asking ? (
        <Choices
          key={step}
          unit={step}
          target={step === "tens" ? tensAnswer : onesAnswer}
          onPick={answer}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 12,
  },
});
