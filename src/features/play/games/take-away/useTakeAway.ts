import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { COUNT_STEP_MS, SOLVED_HANDOFF_MS } from "@/features/play/games/shared/timing";
import { useScheduler } from "@/features/play/games/shared/hooks/useScheduler";
import { sfx } from "@/services/audio";
import type { TakeAwayProps } from "@/types/domain";

import {
  DRAFT_VERSION,
  SLOTS,
  TAKE_START_MS,
  TAKE_STEP_MS,
  withFx,
  type FxKind,
  type FxMap,
  type Step,
} from "./takeAwayLogic";

type Callbacks = Pick<
  TakeAwayProps,
  "onStruggle" | "onAttempt" | "onSolved" | "draft" | "onDraft" | "waiting"
>;

/**
 * Runs the watch -> count -> solved story: Brijo takes the counters away one
 * by one, then the child counts what is left and picks the answer.
 */
export function useTakeAway(
  start: number,
  away: number,
  left: number,
  { waiting = false, onStruggle, onAttempt, onSolved, draft, onDraft }: Callbacks,
) {
  const schedule = useScheduler();

  const awaySlots = useMemo(() => SLOTS.slice(start - away, start), [start, away]);
  const resumed = draft?.version === DRAFT_VERSION && draft.regrouping === true;
  const [taken, setTaken] = useState<number[]>(() => (resumed ? awaySlots : []));
  const [step, setStep] = useState<Step>(resumed ? "count" : "watch");
  const [misses, setMisses] = useState(resumed ? (draft?.misses ?? 0) : 0);
  const talliedRef = useRef<number[]>([]);
  const [fx, setFx] = useState<FxMap>({});
  const doneRef = useRef(false);
  const [hinting, setHinting] = useState(false);

  useEffect(() => {
    onDraft?.({ version: DRAFT_VERSION, misses, regrouping: step !== "watch" });
  }, [onDraft, misses, step]);

  const fire = useCallback(
    (
      ids: readonly number[],
      kind: FxKind,
      delayFor: (i: number) => number,
      labelFor?: (i: number) => number,
    ) => {
      setFx((prev) => withFx(prev, ids, kind, delayFor, labelFor));
    },
    [],
  );

  const countAlong = useCallback(
    (ids: readonly number[], from = 0) => {
      fire(
        ids,
        "count",
        (i) => i * COUNT_STEP_MS,
        (i) => from + i + 1,
      );
      ids.forEach((_, k) =>
        schedule(() => sfx.snap(from + k), k * COUNT_STEP_MS),
      );
      return ids.length * COUNT_STEP_MS;
    },
    [fire, schedule],
  );

  useEffect(() => {
    if (step !== "watch" || waiting) return;
    const timers = awaySlots.map((slot, k) =>
      setTimeout(() => {
        setTaken(awaySlots.slice(0, k + 1));
        sfx.pickup();
        fire([slot], "count", () => 120, () => k + 1);
      }, TAKE_START_MS + k * TAKE_STEP_MS),
    );
    timers.push(
      setTimeout(() => {
        setTaken(awaySlots);
        sfx.groupPulse();
        setStep("count");
      }, TAKE_START_MS + away * TAKE_STEP_MS + 300),
    );
    return () => timers.forEach(clearTimeout);
  }, [step, waiting, awaySlots, away, fire]);

  const tally = useCallback(
    (slot: number) => {
      if (step !== "count") return;
      if (talliedRef.current.includes(slot)) return;
      const next = [...talliedRef.current, slot];
      talliedRef.current = next;
      fire([slot], "count", () => 0, () => next.length);
      sfx.snap(next.length - 1);
    },
    [step, fire],
  );

  const remaining = SLOTS.filter((s) => s < start && !taken.includes(s));

  const pick = (n: number) => {
    if (step !== "count" || doneRef.current) return;
    const correct = n === left;
    onAttempt?.({ target: left, answer: n, correct });
    if (!correct) {
      setMisses((m) => m + 1);
      talliedRef.current = [];
      sfx.nudge();
      setHinting(true);
      const end = countAlong(remaining);
      schedule(() => setHinting(false), end + 600);
      schedule(onStruggle, end);
      return;
    }
    doneRef.current = true;
    setStep("solved");
    countAlong(remaining);
    schedule(() => sfx.solved(), remaining.length * COUNT_STEP_MS);
    schedule(onSolved, remaining.length * COUNT_STEP_MS + SOLVED_HANDOFF_MS);
  };

  return { step, taken, remaining, fx, hinting, tally, pick };
}
