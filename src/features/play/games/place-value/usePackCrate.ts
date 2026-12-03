import { useEffect, useRef, useState, type ComponentRef } from "react";
import type { View } from "react-native";

import { sfx } from "@/services/audio";

import { claimSlot, inside, slotsOnTable, type Step } from "./packTensLogic";

const CLOSE_MS = 450;
const AUTO_STEP_MS = 160;

/**
 * The packing half of PackTens: loose items go into one crate at a time, each full crate closes onto the shelf, and
 * when fewer than ten remain the partly-filled crate empties again and `onAllPacked` fires. Refs mirror every tap
 * synchronously so a double tap, a drag-and-tap or the auto-fill can't count one item twice.
 */
export function usePackCrate(
  a: number,
  step: Step,
  waiting: boolean,
  schedule: (fn: () => void, ms: number) => void,
  onAllPacked: () => void,
) {
  const [packed, setPacked] = useState<number[]>([]);
  const [inCrate, setInCrate] = useState(0);
  const [shelf, setShelf] = useState(0);
  const [handFilled, setHandFilled] = useState(false);
  const closingRef = useRef(false);
  const crateRef = useRef(0);
  /** Slots already in a crate, kept in step with every tap so a double tap or drag-and-tap can't count one item twice. */
  const packedRef = useRef(new Set<number>());
  const fillingRef = useRef(false);
  const frameRef = useRef<ComponentRef<typeof View>>(null);

  const remaining = a - packed.length;

  const pack = (slot: number) => {
    if (step !== "pack" || waiting || closingRef.current) return;
    if (crateRef.current >= 10 || !claimSlot(packedRef.current, slot)) return;
    sfx.snap(crateRef.current);
    crateRef.current += 1;
    setPacked((prev) => (prev.includes(slot) ? prev : [...prev, slot]));
    setInCrate(crateRef.current);
  };

  useEffect(() => {
    if (inCrate < 10 || closingRef.current) return;
    closingRef.current = true;
    schedule(() => {
      sfx.bundle();
      setShelf((n) => n + 1);
      crateRef.current = 0;
      setInCrate(0);
      setHandFilled(true);
      closingRef.current = false;
    }, CLOSE_MS);
  }, [inCrate, schedule]);

  useEffect(() => {
    if (step !== "pack" || closingRef.current) return;
    if (remaining + inCrate >= 10) return;
    if (inCrate > 0) {
      closingRef.current = true;
      schedule(() => {
        setPacked((prev) => {
          prev.slice(prev.length - inCrate).forEach((slot) => packedRef.current.delete(slot));
          return prev.slice(0, prev.length - inCrate);
        });
        crateRef.current = 0;
        setInCrate(0);
        sfx.release();
        closingRef.current = false;
      }, 600);
      return;
    }
    sfx.groupPulse();
    schedule(onAllPacked, 500);
  }, [step, remaining, inCrate, schedule, onAllPacked]);

  const dropOnCrate = (slot: number, x: number, y: number) => {
    frameRef.current?.measureInWindow((fx, fy, fw, fh) => {
      if (inside(x, y, fx, fy, fw, fh)) pack(slot);
    });
  };

  const autoFill = () => {
    if (step !== "pack" || waiting || closingRef.current || fillingRef.current) return;
    if (!handFilled) {
      sfx.nudge();
      return;
    }
    const need = 10 - inCrate;
    const next = slotsOnTable(a, "pack", shelf)
      .filter((i) => !packed.includes(i))
      .slice(0, need);
    if (next.length < need) return;
    fillingRef.current = true;
    next.forEach((slot, k) =>
      schedule(() => {
        pack(slot);
        if (k === next.length - 1) {
          fillingRef.current = false;
        }
      }, k * AUTO_STEP_MS),
    );
  };

  return { packed, inCrate, shelf, handFilled, frameRef, pack, dropOnCrate, autoFill };
}
