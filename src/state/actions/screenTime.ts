import { DAILY_LIMIT_CHOICES, SCREEN_TIME_ENABLED, dailyLimitSeconds } from "@/types/domain";

import { setState, todayKey } from "../core";

export const screenTimeActions = {
  ensureToday() {
    const day = todayKey();
    setState((s) => (s.screenTime.day === day ? s : { ...s, screenTime: { day, usedSeconds: 0, byChild: {} } }));
  },

  tickScreenTime(seconds = 1) {
    if (!SCREEN_TIME_ENABLED) return;
    const day = todayKey();
    setState((s) => {
      const child = s.activeProfileId;
      if (!child) return s;
      const today = s.screenTime.day === day ? (s.screenTime.byChild ?? {}) : {};
      const used = Math.min(dailyLimitSeconds(s.dailyLimitMinutes), (today[child] ?? 0) + seconds);
      return { ...s, screenTime: { day, usedSeconds: 0, byChild: { ...today, [child]: used } } };
    });
  },

  /**
   * Sets the daily limit, which each child gets on their own; Off removes it. Time a child already played today still
   * counts: lowering the limit below it ends their play for today, and raising it gives the rest back. Only the listed
   * choices are accepted.
   */
  setDailyLimit(minutes: number) {
    if (!DAILY_LIMIT_CHOICES.some((m) => m === minutes)) return;
    setState((s) => (s.dailyLimitMinutes === minutes ? s : { ...s, dailyLimitMinutes: minutes }));
  },
};
