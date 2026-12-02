import { useSyncExternalStore } from "react";

import type { ChildProfile, AppState } from "@/types/models";
import { SCREEN_TIME_ENABLED, dailyLimitSeconds } from "@/types/domain";

import { getSnapshot, isHydrated, subscribe } from "./core";

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot);
}

export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, isHydrated);
}

export function useActiveProfile(): ChildProfile | null {
  const s = useAppState();
  return s.profiles.find((p) => p.id === s.activeProfileId) ?? null;
}

/** Seconds of play the child playing now has left today (Infinity with no limit). Each child has their own limit. */
export function secondsLeftToday(s: Pick<AppState, "dailyLimitMinutes" | "screenTime" | "activeProfileId">): number {
  const limit = dailyLimitSeconds(s.dailyLimitMinutes);
  if (!SCREEN_TIME_ENABLED || limit === Infinity) return limit;
  const used = s.activeProfileId ? (s.screenTime.byChild?.[s.activeProfileId] ?? 0) : 0;
  return Math.max(0, limit - used);
}

export function useScreenTimeRemaining(): number {
  return secondsLeftToday(useAppState());
}
