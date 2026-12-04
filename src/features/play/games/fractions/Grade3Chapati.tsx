import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { FadeIn } from "react-native-reanimated";
import { COUNT_STEP_MS, SOLVED_HANDOFF_MS } from "@/features/play/games/shared/timing";

import { sfx } from "@/services/audio";
import { narration } from "@/services/voice/narration";
import type { FractionProps } from "@/types/domain";

import { Prompt, partStyles } from "../place-value/parts";
import { Lockable } from "@/features/play/games/shared/playLock";
import { useCountAloud } from "../number-track/useCountAloud";

import { useScheduler } from "@/features/play/games/shared/hooks/useScheduler";
import { ChapatiBoard } from "./ChapatiBoard";
import { CUTS, QUARTERS, chapatiPrompt, fractionChoices, type ChapatiStep, type Cut } from "./chapatiLogic";
import { FractionChoice, SolvedFraction } from "./FractionButton";
import { useSliceGesture } from "./useSliceGesture";
import { useMeasuredSize } from "@/features/play/games/shared/hooks/useMeasuredSize";

const DRAFT_VERSION = 1;
const COUNT_HOLD_MS = 1400;

export default function Grade3Chapati({ level = 0, parts, waiting = false, onStruggle, onAttempt, onSolved, draft, onDraft }: Readonly<FractionProps>) {
  const schedule = useScheduler();
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [step, setStep] = useState<ChapatiStep>("cut");
  const [counted, setCounted] = useState(0);
  const [misses, setMisses] = useState(draft?.version === DRAFT_VERSION ? draft.misses : 0);
  const { size, onLayout } = useMeasuredSize();
  const doneRef = useRef(false);

  useEffect(() => {
    onDraft?.({ version: DRAFT_VERSION, misses });
  }, [onDraft, misses]);

  const cut = (line: Cut) => {
    if (step !== "cut" || waiting || cuts.includes(line)) return;
    sfx.bundle();
    const now = [...cuts, line];
    setCuts(now);
    if (now.length === CUTS.length) schedule(() => setStep("name"), 600);
  };

  const { stop: stopCounting, countAloud } = useCountAloud(schedule);

  /** Counts the quarters aloud, lighting each as Brijo says its number, then carries on. */
  const countPieces = (then: () => void) => {
    stopCounting();
    const run = QUARTERS.map((_, i) => i + 1);
    const finish = () => {
      schedule(() => {
        setCounted(0);
        then();
      }, COUNT_HOLD_MS);
    };
    const light = (i: number) => {
      sfx.snap(i);
      setCounted(i + 1);
    };
    if (!narration.isVoiceOn()) {
      run.forEach((_, i) => schedule(() => light(i), (i + 1) * COUNT_STEP_MS));
      schedule(finish, run.length * COUNT_STEP_MS);
      return;
    }
    countAloud(run, light, finish);
  };

  const pick = (bottom: number) => {
    if (step !== "name" || doneRef.current || waiting) return;
    const correct = bottom === parts;
    onAttempt?.({ target: parts, answer: bottom, correct });
    if (!correct) {
      setMisses((m) => m + 1);
      sfx.nudge();
      countPieces(() => onStruggle?.());
      return;
    }
    doneRef.current = true;
    setStep("solved");
    schedule(() => sfx.solved(), 300);
    schedule(onSolved, SOLVED_HANDOFF_MS);
  };

  const box = size ? Math.max(180, Math.min(size.w - 40, size.h - 40)) : 0;
  const { slice, trail } = useSliceGesture({ enabled: step === "cut" && !waiting, r: box * 0.38, half: box / 2, onCut: cut });
  const tag = `g3-l${String(level).padStart(2, "0")}`;
  const clip = { cut: `${tag}-cut`, name: `${tag}-name`, solved: "" }[step];

  return (
    <View style={styles.root} testID={`g3-chapati-l${level}-${parts}`}>
      <Prompt text={chapatiPrompt(step, parts)} clipId={clip} waiting={waiting} silent={step === "solved"} />

      <View style={styles.stage} onLayout={onLayout}>
        {size ? <ChapatiBoard box={box} cuts={cuts} step={step} counted={counted} trail={trail} slice={slice} onCut={cut} /> : null}
      </View>

      <View style={styles.actions}>
        {step === "name" ? (
          <Lockable entering={FadeIn.duration(220)} style={partStyles.choices}>
            {fractionChoices(parts).map((f) => (
              <FractionChoice key={`1-${f.bottom}`} top={f.top} bottom={f.bottom} onPress={() => pick(f.bottom)} />
            ))}
          </Lockable>
        ) : null}
        {step === "solved" ? <SolvedFraction bottom={parts} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 10 },
  stage: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
  actions: { minHeight: 84, alignItems: "center", justifyContent: "center" },
});
