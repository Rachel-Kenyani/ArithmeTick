import { useCallback, useEffect, useRef } from "react";

import { narration } from "@/services/voice/narration";

import { followCount } from "./followCount";

const MAX_SILENT_MS = 3000;

/**
 * Counts `run` aloud with Brijo's voice and lights each number as she says it (she waits for each clip to finish, so a
 * fixed timer drifted out of step with her). Returns `stop` to end any count in flight and `countAloud(run, light,
 * done)`, which stops the previous count first. Stops on unmount. The caller handles the voice-off case.
 */
export function useCountAloud(schedule: (fn: () => void, ms: number) => void) {
  const stopFollowing = useRef<(() => void) | null>(null);
  useEffect(() => () => stopFollowing.current?.(), []);

  const stop = useCallback(() => stopFollowing.current?.(), []);

  const countAloud = (run: number[], light: (index: number) => void, done: () => void) => {
    const follower = followCount(run, narration.subscribe, light, () => {
      stopFollowing.current = null;
      done();
    });
    stopFollowing.current = follower.stop;
    // If no word is ever reported (no recording and no phone voice), still carry on.
    schedule(() => {
      if (!follower.hasBegun()) follower.finish();
    }, MAX_SILENT_MS);
    narration.count(run);
  };

  return { stop, countAloud };
}
