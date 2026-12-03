import { StyleSheet, View } from "react-native";

import { DONE_GAP, DONE_H } from "../ten-frame/constants";
import { WhiteTenFrame } from "@/features/play/games/shared/components/WhiteTenFrame";
import { useBoardLayout } from "@/features/play/games/shared/hooks/useBoardLayout";
import { useCalmMotion } from "@/hooks/useCalm";
import type { TakeAwayProps } from "@/types/domain";

import { Choices, Counter, Equation, TakeAwayBasket } from "./TakeAwayParts";
import { choicesFor, clampTakeAway, itemName } from "./takeAwayLogic";
import { useTakeAway } from "./useTakeAway";

export default function Grade1TakeAway({
  level,
  start: startProp,
  away: awayProp,
  item = "cap",
  ...callbacks
}: Readonly<TakeAwayProps>) {
  const { start, away, left } = clampTakeAway(startProp, awayProp);
  const reduced = useCalmMotion();
  const { layout: L, onLayout } = useBoardLayout();
  const cell = L.cap;
  const sg = L.sectionGap;
  const { step, taken, remaining, fx, hinting, tally, pick } = useTakeAway(
    start,
    away,
    left,
    callbacks,
  );

  return (
    <View
      style={styles.root}
      onLayout={onLayout}
      testID={`g1-takeaway-l${level ?? 0}-${start}-${away}`}
    >
      <TakeAwayBasket
        item={item}
        taken={taken}
        fx={fx}
        reduced={reduced}
        cell={cell}
      />

      <View style={{ height: sg }} />
      <View style={{ height: L.eqH, justifyContent: "center" }}>
        <Equation start={start} away={away} left={left} step={step} />
      </View>
      <View style={{ height: DONE_GAP }} />

      <View style={[styles.action, { height: DONE_H }]}>
        {step === "count" ? (
          <Choices options={choicesFor(left, start)} onPick={pick} />
        ) : null}
      </View>

      <View style={{ height: sg }} />
      <WhiteTenFrame
        cell={L.cell}
        gap={L.gap}
        pad={L.framePad}
        win={step === "solved"}
        style={step === "watch" && !hinting ? styles.muted : null}
        accessibilityLabel={`Board with ${remaining.length} left`}
        renderSlot={(slot) =>
          remaining.includes(slot) ? (
            <Counter
              item={item}
              slot={slot}
              size={cell}
              fx={fx[slot]}
              reduced={reduced}
              onPress={step === "count" ? tally : undefined}
              label={
                step === "count"
                  ? `${itemName(item)} on the frame. Tap to count it`
                  : `${itemName(item)} on the frame`
              }
            />
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
  },
  muted: { opacity: 0.4 },
  action: { justifyContent: "center" },
});
