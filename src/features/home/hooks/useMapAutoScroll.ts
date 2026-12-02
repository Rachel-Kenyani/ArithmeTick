import { useCallback, useRef, useState } from "react";
import type { LayoutChangeEvent, ScrollViewInstance } from "react-native";

import { mapScrollTarget } from "@/features/home/hooks/mapScrollTarget";

/**
 * Keeps the child's current level (or the one just unlocked) in view. The scroll is retried on every layout and
 * content-size change until it can land, because the map grows to full height after the first layout.
 */
export function useMapAutoScroll(allDone: boolean) {
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [regionHeight, setRegionHeight] = useState(0);
  const regionHeightRef = useRef(0);
  const mapTop = useRef<number | null>(null);
  const contentHeight = useRef(0);
  const pendingFocus = useRef<number | null>(null);

  const tryScroll = useCallback(() => {
    const target = mapScrollTarget({
      focusY: pendingFocus.current,
      mapTop: mapTop.current,
      regionHeight: regionHeightRef.current,
      contentHeight: contentHeight.current,
      allDone,
    });
    if (target === null) {
      return;
    }
    scrollRef.current?.scrollTo({ y: target.y, animated: false });
    if (target.reachable) {
      pendingFocus.current = null;
    }
  }, [allDone]);

  const handleRegionLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const h = Math.round(e.nativeEvent.layout.height);
      regionHeightRef.current = h;
      setRegionHeight((prev) => (prev === h ? prev : h));
      tryScroll();
    },
    [tryScroll],
  );
  const handleMapLayout = useCallback(
    (e: LayoutChangeEvent) => {
      mapTop.current = e.nativeEvent.layout.y;
      tryScroll();
    },
    [tryScroll],
  );
  const handleContentSizeChange = useCallback(
    (_w: number, h: number) => {
      contentHeight.current = h;
      tryScroll();
    },
    [tryScroll],
  );
  const handleFocusY = useCallback(
    (y: number) => {
      pendingFocus.current = y;
      requestAnimationFrame(tryScroll);
    },
    [tryScroll],
  );
  /** Once the child scrolls by hand, stop pulling the map back. */
  const handleUserScroll = useCallback(() => {
    pendingFocus.current = null;
  }, []);

  return {
    scrollRef,
    regionHeight,
    handleRegionLayout,
    handleMapLayout,
    handleContentSizeChange,
    handleFocusY,
    handleUserScroll,
  };
}
