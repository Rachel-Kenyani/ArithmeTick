import { createContext, useContext, useEffect, type ComponentProps, type ReactNode } from "react";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { useCalmMotion } from "@/hooks/useCalm";

import { lockOpacity } from "./lockOpacity";

const FADE_MS = 200;

const PlayLockContext = createContext(false);

/** Tells the play pieces underneath whether Brijo is still reading the instruction, so the board is locked. */
export function PlayLockProvider({ locked, children }: Readonly<{ locked: boolean; children: ReactNode }>) {
  return <PlayLockContext.Provider value={locked}>{children}</PlayLockContext.Provider>;
}

export function usePlayLocked(): boolean {
  return useContext(PlayLockContext);
}

/** A group of tappable pieces that dims while the board is locked. Never wrap the prompt or read-only displays. */
export function Lockable({ style, ...rest }: ComponentProps<typeof Animated.View>) {
  const locked = usePlayLocked();
  const calm = useCalmMotion();
  const opacity = useSharedValue(lockOpacity(locked));

  useEffect(() => {
    const target = lockOpacity(locked);
    opacity.set(calm ? target : withTiming(target, { duration: FADE_MS }));
  }, [locked, calm, opacity]);

  const lockStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return <Animated.View pointerEvents="box-none" {...rest} style={[style, lockStyle]} />;
}
