import { useCallback, useEffect, useRef, useState } from "react";
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from "react-native";

import { mapScrollTarget } from "@/features/home/hooks/mapScrollTarget";

/**
 * Keeps the child's current level (or the one just unlocked) in view. The scroll is retried on every layout and
 * content-size change until it can land, because the map grows to full height after the first layout.
 */
const RETRY_MS = 100;
const MAX_ATTEMPTS = 10;

export function useMapAutoScroll(allDone: boolean) {
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [regionHeight, setRegionHeight] = useState(0);
  const regionHeightRef = useRef(0);
  const mapTop = useRef<number | null>(null);
  const contentHeight = useRef(0);
  const pendingFocus = useRef<number | null>(null);
  const targetY = useRef<number | null>(null);

  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tryScrollRef = useRef<() => void>(() => {});
  const attempts = useRef(0);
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
    // Android can drop a scroll sent before its own layout catches up, so keep sending it until the map reports it
    // has arrived (handleScroll), for up to about a second.
    if (retryTimer.current) {
      clearTimeout(retryTimer.current);
    }
    if (attempts.current < MAX_ATTEMPTS) {
      attempts.current += 1;
      retryTimer.current = setTimeout(() => tryScrollRef.current(), RETRY_MS);
    }
    targetY.current = target.reachable ? target.y : null;
  }, [allDone]);
  useEffect(() => {
    tryScrollRef.current = tryScroll;
  }, [tryScroll]);
  useEffect(
    () => () => {
      if (retryTimer.current) {
        clearTimeout(retryTimer.current);
      }
    },
    [],
  );

  const settle = useCallback(() => {
    pendingFocus.current = null;
    targetY.current = null;
    if (retryTimer.current) {
      clearTimeout(retryTimer.current);
      retryTimer.current = null;
    }
  }, []);
  /** The map has arrived at the level: stop sending the scroll. */
  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = targetY.current;
      if (y !== null && Math.abs(e.nativeEvent.contentOffset.y - y) <= 2) {
        settle();
      }
    },
    [settle],
  );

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
      attempts.current = 0;
      requestAnimationFrame(tryScroll);
    },
    [tryScroll],
  );
  /** Once the child scrolls by hand, stop pulling the map back. */
  const handleUserScroll = settle;

  return {
    scrollRef,
    regionHeight,
    handleRegionLayout,
    handleMapLayout,
    handleContentSizeChange,
    handleFocusY,
    handleUserScroll,
    handleScroll,
  };
}
