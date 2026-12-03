import { useEffect, useState } from "react";

import { narration } from "@/services/voice/narration";

const SHORT_COUNT_MS = 1200;
const QUIET_FALLBACK_MS = 2500;

/**
 * While the "open a crate" step is showing, counts the loose items aloud so the child sees there aren't enough.
 * Starts once Brijo's prompt has finished (or after a quiet fallback if it never starts). Returns true once counted.
 */
export function useShortCount(
  active: boolean,
  loose: number,
  showBubbles: (keys: string[], stepMs: number) => void,
  schedule: (fn: () => void, ms: number) => void,
): boolean {
  const [shortCounted, setShortCounted] = useState(false);

  useEffect(() => {
    if (!active || shortCounted) return;
    let heard = false;
    let started = false;
    const countShort = () => {
      if (started) return;
      started = true;
      showBubbles(Array.from({ length: loose }, (_, i) => `loose-${i}`), SHORT_COUNT_MS);
      Array.from({ length: loose }, (_, i) => schedule(() => narration.number(i + 1), i * SHORT_COUNT_MS));
      schedule(() => setShortCounted(true), loose * SHORT_COUNT_MS);
    };
    const unsubscribe = narration.subscribe((range) => {
      if (range) {
        heard = true;
      } else if (heard) {
        countShort();
      }
    });
    const fallback = setTimeout(() => {
      if (!heard) countShort();
    }, QUIET_FALLBACK_MS);
    return () => {
      unsubscribe();
      clearTimeout(fallback);
    };
  }, [active, shortCounted, loose, showBubbles, schedule]);

  return shortCounted;
}
