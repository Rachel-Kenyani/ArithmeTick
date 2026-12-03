import { useCallback, useRef, useState } from "react";

import type { Bubble } from "./parts";

/**
 * Count-bubble state for a row of items. `show` labels each key 1, 2, 3... with a staggered delay; the shared counter
 * gives every call a fresh `n` so a bubble that's shown again replays its animation.
 */
export function useCountBubbles() {
  const [bubbles, setBubbles] = useState<Partial<Record<string, Bubble>>>({});
  const counter = useRef(0);

  const show = useCallback((keys: string[], stepMs: number) => {
    setBubbles((prev) => {
      const next = { ...prev };
      keys.forEach((k, i) => {
        counter.current += 1;
        next[k] = { label: i + 1, delayMs: i * stepMs, n: counter.current };
      });
      return next;
    });
  }, []);

  return { bubbles, show };
}
