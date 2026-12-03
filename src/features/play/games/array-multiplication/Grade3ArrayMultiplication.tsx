import { StyleSheet, View } from "react-native";

import { useCalmMotion } from "@/hooks/useCalm";
import type { ArrayProps } from "@/types/domain";

import { DoneButton } from "@/features/play/games/shared/components/DoneButton";
import { useMeasuredSize } from "@/features/play/games/shared/hooks/useMeasuredSize";
import { AnswerChoices } from "./AnswerChoices";
import { ArrayBuilder, SKIP_W } from "./ArrayBuilder";
import { Equation } from "./Equation";
import { GoalPill } from "./GoalPill";
import { buildPitch } from "./logic";
import { useArrayRound } from "./useArrayRound";

const GOAL_H = 68;
const EQ_H = 64;
const FOOT_H = 72;

export default function Grade3ArrayMultiplication({ level, item = "cap", rows, cols, palActive, waiting = false, onStruggle, onAttempt, onSolved, draft, onDraft }: Readonly<ArrayProps>) {
  const reduced = useCalmMotion();
  const { size, onLayout } = useMeasuredSize();
  const round = useArrayRound({ level, rows, cols, palActive, waiting, onStruggle, onAttempt, onSolved, draft, onDraft });
  const { pz, phase, dims, feedback, shownRows } = round;

  const stageW = size ? size.w - 24 : 0;
  const stageH = size ? size.h - GOAL_H - EQ_H - FOOT_H - 24 : 0;

  return (
    <View style={styles.root} onLayout={onLayout} testID={`g3-board-l${level ?? 0}-${pz.rows}x${pz.cols}`}>
      {size ? (
        <>
          <View style={[styles.center, { height: GOAL_H }]}>
            <GoalPill pz={pz} phase={phase} feedback={feedback} />
          </View>

          <View style={[styles.center, { height: EQ_H }]}>
            <Equation pz={pz} phase={phase} />
          </View>

          <View style={[styles.center, styles.stage]}>
            <ArrayBuilder
              pz={pz}
              dims={dims}
              item={item}
              pitch={buildPitch(stageW, stageH, SKIP_W)}
              palActive={palActive}
              locked={phase !== "build"}
              countedRows={phase === "show" || shownRows > 0 ? shownRows : undefined}
              hinting={!round.grabbed}
              reduced={reduced}
              onDims={round.onDims}
              onGrab={round.onGrab}
            />
          </View>

          <View style={[styles.center, { height: FOOT_H }]}>
            {phase === "build" ? <DoneButton count={dims.rows * dims.cols} onPress={round.checkArray} /> : null}
            {phase === "answer" ? <AnswerChoices pz={pz} onPick={round.pickAnswer} /> : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 12, paddingVertical: 12 },
  center: { alignItems: "center", justifyContent: "center" },
  stage: { flex: 1 },
});
