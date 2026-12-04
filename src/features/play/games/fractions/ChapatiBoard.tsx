import { Pressable, StyleSheet } from "react-native";
import { GestureDetector, type usePanGesture } from "react-native-gesture-handler";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Text as SvgText } from "react-native-svg";

import { CHAPATI_EDGE, ChapatiBody } from "@/components/illustrations/ChapatiArt";
import { colors } from "@/theme";

import { TARGET } from "../place-value/parts";
import { QUARTERS, chapatiPieces, cutLabel, edges, pieceGap, wedge, type ChapatiStep, type Cut, type Stroke } from "./chapatiLogic";
import { Lockable } from "@/features/play/games/shared/playLock";

type Props = Readonly<{
  box: number;
  cuts: Cut[];
  step: ChapatiStep;
  /** How many quarters are lit and numbered while Brijo counts them. */
  counted: number;
  trail: Stroke | null;
  slice: ReturnType<typeof usePanGesture>;
  onCut: (line: Cut) => void;
}>;

/** The chapati: whole or cut into halves/quarters, the dashed cut lines, the finger trail and the tap targets for each line. */
export function ChapatiBoard({ box, cuts, step, counted, trail, slice, onCut }: Props) {
  const r = box * 0.38;
  const pieces = chapatiPieces(cuts);
  const gap = box * pieceGap(cuts);
  const cutting = step === "cut";
  return (
    <GestureDetector gesture={slice}>
      <Lockable style={{ width: box, height: box }} accessibilityLabel={`Chapati, ${cutLabel(cuts.length)}`}>
        <Svg width={box} height={box} viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}>
          {pieces.length === 0 ? (
            <ChapatiBody r={r} id="whole" />
          ) : (
            pieces.map((q, i) => {
              const number = pieces === QUARTERS && i < counted ? i + 1 : null;
              const lit = number !== null;
              const mid = (((q.from + q.to) / 2) * Math.PI) / 180;
              const nx = Math.cos(mid) * r * 0.55;
              const ny = Math.sin(mid) * r * 0.55;
              return (
                <G key={q.id} transform={`translate(${q.dx * gap} ${q.dy * gap})`}>
                  <Defs>
                    <ClipPath id={`piece-${q.id}`}>
                      <Path d={wedge(r * 1.1, q.from, q.to)} />
                    </ClipPath>
                  </Defs>
                  <G clipPath={`url(#piece-${q.id})`}>
                    <ChapatiBody r={r} id={q.id} />
                  </G>
                  <Path d={edges(r * 1.02, q.from, q.to)} fill="none" stroke={CHAPATI_EDGE} strokeWidth={2} strokeLinejoin="round" />
                  {lit ? <Path d={wedge(r * 1.04, q.from, q.to)} fill="none" stroke={colors.atPurple} strokeWidth={4} strokeLinejoin="round" /> : null}
                  {number === null ? null : (
                    <>
                      <Circle cx={nx} cy={ny} r={r * 0.2} fill={colors.white} stroke={colors.atPurple} strokeWidth={3} />
                      <SvgText x={nx} y={ny + r * 0.085} fontSize={r * 0.24} fontWeight="bold" fill={colors.atInk} textAnchor="middle">
                        {number}
                      </SvgText>
                    </>
                  )}
                </G>
              );
            })
          )}
          {cutting && !cuts.includes("down") ? <Line x1={0} y1={-r - 10} x2={0} y2={r + 10} stroke={colors.atPurple} strokeWidth={3} strokeDasharray="8 7" /> : null}
          {cutting && !cuts.includes("across") ? <Line x1={-r - 10} y1={0} x2={r + 10} y2={0} stroke={colors.atPurple} strokeWidth={3} strokeDasharray="8 7" /> : null}
          {trail && cutting ? <Line {...trail} stroke={colors.atInk} strokeWidth={4} strokeLinecap="round" opacity={0.5} /> : null}
        </Svg>

        {cutting && !cuts.includes("down") ? (
          <Pressable onPress={() => onCut("down")} accessibilityRole="button" accessibilityLabel="Cut down the middle" style={[styles.cutHit, { left: box / 2 - TARGET / 2, top: box / 2 - r - 10, width: TARGET, height: (r + 10) * 2 }]} />
        ) : null}
        {cutting && !cuts.includes("across") ? (
          <Pressable onPress={() => onCut("across")} accessibilityRole="button" accessibilityLabel="Cut across the middle" style={[styles.cutHit, { top: box / 2 - TARGET / 2, left: box / 2 - r - 10, height: TARGET, width: (r + 10) * 2 }]} />
        ) : null}
      </Lockable>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  cutHit: { position: "absolute" },
});
