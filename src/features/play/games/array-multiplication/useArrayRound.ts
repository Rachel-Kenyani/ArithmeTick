import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { sfx } from "@/services/audio";
import { narration } from "@/services/voice/narration";
import type { ArrayProps } from "@/types/domain";

import { useScheduler } from "@/features/play/games/shared/hooks/useScheduler";
import {
  LIMITS,
  SHOW_AFTER_MISSES,
  boardLine,
  constrain,
  missKind,
  missLine,
  normalizePuzzle,
  recountLine,
  resumeArray,
  showLine,
  type ArrayPhase,
  type Dims,
} from "./logic";

const LOCK_HOLD_MS = 1000;
const SHOW_START_MS = 2600;
const RECOUNT_START_MS = 1500;
const SHOW_ROW_MS = 1100;
const SOLVED_AT_MS = 1600;

/** One round of building an array and counting it: phases, misses, the reveal after repeated misses, and what Brijo says. */
export function useArrayRound({ level, rows: targetRows, cols: targetCols, waiting = false, onStruggle, onAttempt, onSolved, draft, onDraft }: Readonly<ArrayProps>) {
  const pz = useMemo(() => normalizePuzzle(targetRows, targetCols), [targetRows, targetCols]);
  const schedule = useScheduler();
  const [resumed] = useState(() => resumeArray(draft));
  const [phase, setPhase] = useState<ArrayPhase>(resumed.answering ? "answer" : "build");
  const [childDims, setChildDims] = useState<Dims>(resumed.dims);
  const [grabbed, setGrabbed] = useState(resumed.dims.rows * resumed.dims.cols > 1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [shownRows, setShownRows] = useState(0);
  const missesRef = useRef(draft?.misses ?? 0);
  const tag = `g3-l${String(level ?? 0).padStart(2, "0")}`;

  const dims = phase === "build" ? constrain(childDims, LIMITS) : { rows: pz.rows, cols: pz.cols };

  const onDims = useCallback((rows: number, cols: number) => {
    setChildDims({ rows, cols });
    sfx.snap(rows * cols);
  }, []);
  const onGrab = useCallback(() => setGrabbed(true), []);

  const miss = (line: string, clip: string) => {
    missesRef.current += 1;
    sfx.release();
    onStruggle();
    setFeedback(line);
    narration.prompt(line, clip);
  };

  const showSkipCount = () => {
    for (let row = 1; row <= pz.rows; row += 1) {
      schedule(() => {
        setShownRows(row);
        sfx.snap(row * pz.cols);
      }, RECOUNT_START_MS + (row - 1) * SHOW_ROW_MS);
    }
  };

  const checkArray = () => {
    if (phase !== "build") return;
    const kind = missKind(dims, pz);
    const revealed = kind !== null && missesRef.current + 1 >= SHOW_AFTER_MISSES;
    onAttempt?.({ target: pz.count, answer: dims.rows * dims.cols, correct: kind === null, revealed });
    if (kind) {
      onDraft?.({ misses: missesRef.current + 1, rows: dims.rows, cols: dims.cols });
      if (missesRef.current + 1 >= SHOW_AFTER_MISSES) {
        setChildDims({ rows: pz.rows, cols: pz.cols });
        setGrabbed(true);
        setPhase("show");
        miss(showLine(pz), `${tag}-show`);
        for (let row = 1; row <= pz.rows; row += 1) {
          schedule(() => {
            setShownRows(row);
            sfx.snap(row * pz.cols);
          }, SHOW_START_MS + (row - 1) * SHOW_ROW_MS);
        }
        schedule(() => {
          setFeedback(null);
          setShownRows(0);
          setPhase("answer");
        }, SHOW_START_MS + pz.rows * SHOW_ROW_MS + 900);
      } else {
        miss(missLine(kind, pz), `${tag}-miss-${kind}`);
      }
      return;
    }
    setFeedback(null);
    setPhase("locked");
    sfx.groupPulse();
    schedule(() => sfx.sparkle(), 220);
    schedule(() => setPhase("answer"), LOCK_HOLD_MS);
  };

  const pickAnswer = (n: number) => {
    if (phase !== "answer") return;
    const correct = n === pz.count;
    onAttempt?.({ target: pz.count, answer: n, correct });
    if (!correct) {
      miss(recountLine(pz), `${tag}-recount`);
      showSkipCount();
      return;
    }
    setFeedback(null);
    setPhase("solved");
    sfx.solved();
    schedule(onSolved, SOLVED_AT_MS);
  };

  useEffect(() => {
    const answering = phase === "answer" || phase === "solved";
    onDraft?.(answering ? { misses: missesRef.current, regrouping: true } : { misses: missesRef.current, rows: childDims.rows, cols: childDims.cols });
  }, [onDraft, phase, childDims]);

  const spoken = useMemo(() => boardLine(phase, pz, tag), [phase, pz, tag]);
  useEffect(() => {
    if (!spoken || waiting) return;
    narration.prompt(spoken.text, spoken.clip);
  }, [spoken, waiting]);
  useEffect(() => () => narration.stop(), []);

  return { pz, phase, dims, grabbed, feedback, shownRows, onDims, onGrab, checkArray, pickAnswer };
}
