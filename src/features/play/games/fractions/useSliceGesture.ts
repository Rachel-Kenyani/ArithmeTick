import { useRef, useState } from "react";
import { usePanGesture } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";

import { strokeCut, type Cut, type Stroke } from "./chapatiLogic";

/** A one-finger slice across the chapati: tracks the drawn trail, then reports which dashed line it cut. */
export function useSliceGesture({ enabled, r, half, onCut }: Readonly<{ enabled: boolean; r: number; half: number; onCut: (line: Cut) => void }>) {
  const [trail, setTrail] = useState<Stroke | null>(null);
  const trailRef = useRef<Stroke | null>(null);

  const drawStroke = (stroke: Stroke) => {
    trailRef.current = stroke;
    setTrail(stroke);
  };
  const endStroke = () => {
    const stroke = trailRef.current;
    trailRef.current = null;
    setTrail(null);
    const line = stroke ? strokeCut(stroke, r) : null;
    if (line) onCut(line);
  };
  const slice = usePanGesture({
    enabled,
    maxPointers: 1,
    minDistance: 8,
    onUpdate: (e) => {
      scheduleOnRN(drawStroke, { x1: e.x - e.translationX - half, y1: e.y - e.translationY - half, x2: e.x - half, y2: e.y - half });
    },
    onFinalize: () => {
      scheduleOnRN(endStroke);
    },
  });
  return { slice, trail };
}
