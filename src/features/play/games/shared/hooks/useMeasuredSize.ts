import { useCallback, useState } from "react";
import type { LayoutChangeEvent } from "react-native";

export type Size = { w: number; h: number };

/** True when a layout pass moved by under a pixel, so we skip a re-render over rounding noise. */
export const sameSize = (prev: Size | null, w: number, h: number) =>
  prev !== null && Math.abs(prev.w - w) < 1 && Math.abs(prev.h - h) < 1;

/** The game board's measured size (null until first layout) and the onLayout handler that keeps it current. */
export function useMeasuredSize() {
  const [size, setSize] = useState<Size | null>(null);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (sameSize(prev, width, height) ? prev : { w: width, h: height }));
  }, []);
  return { size, onLayout };
}
