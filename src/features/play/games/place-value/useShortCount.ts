import { useEffect, useRef, useState } from "react";

import { narration } from "@/services/voice/narration";

import { useCountAloud } from "../number-track/useCountAloud";

const QUIET_FALLBACK_MS = 2500;
const SILENT_STEP_MS = 1200;

/**
 * While the "open a crate" step is showing, counts the loose items aloud so the child sees there aren't enough.
 * Starts once Brijo's prompt has finished (or after a quiet fallback if it never starts). Each item lights as she says
 * its number, and each number waits for the one before, so none is cut short. Returns true once counted.
 */
export function useShortCount(
  active: boolean,
  loose: number,
  light: (key: string, label: number) => void,
  schedule: (fn: () => void, ms: number) => void,
): boolean {
  const [shortCounted, setShortCounted] = useState(false);
  const { countAloud } = useCountAloud(schedule);
  const countRef = useRef(countAloud);
  useEffect(() => {
    countRef.current = countAloud;
  });

  useEffect(() => {
    if (!active || shortCounted) return;
    let heard = false;
    let started = false;
    const run = Array.from({ length: loose }, (_, i) => i + 1);
    const countShort = () => {
      if (started) return;
      started = true;
      unsubscribe();
      if (!narration.isVoiceOn()) {
        run.forEach((n, i) => schedule(() => light(`loose-${i}`, n), i * SILENT_STEP_MS));
        schedule(() => setShortCounted(true), loose * SILENT_STEP_MS);
        return;
      }
      countRef.current(run, (i) => light(`loose-${i}`, i + 1), () => setShortCounted(true));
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
  }, [active, shortCounted, loose, light, schedule]);

  return shortCounted;
}
