import { AVATARS, DEFAULT_SOUND, MAX_PROFILES, type ChildProfile, type SoundSettings } from "@/types/models";
import type { Grade } from "@/types/domain";

import { getSnapshot, setState, updateProfile } from "../core";
import { makeProfile } from "../seed";

export const profileActions = {
  addProfile(input: { name: string; grade: Grade; schoolCode?: string | null }): ChildProfile | null {
    const s = getSnapshot();
    if (s.profiles.length >= MAX_PROFILES) return null;
    const used = new Set(s.profiles.map((p) => p.avatar));
    const avatar = AVATARS.find((a) => !used.has(a)) ?? AVATARS[s.profiles.length % AVATARS.length];
    const profile = makeProfile({
      name: input.name.trim(),
      grade: input.grade,
      avatar,
      schoolCode: input.schoolCode?.trim() ? input.schoolCode.trim().toUpperCase() : null,
    });
    setState((prev) => ({ ...prev, profiles: [...prev.profiles, profile] }));
    return profile;
  },

  /** Removes a child from this phone, with their play time today. The account copy is deleted first (progressSync). */
  removeProfile(id: string) {
    setState((s) => {
      if (!s.profiles.some((p) => p.id === id)) return s;
      const { [id]: _gone, ...byChild } = s.screenTime.byChild ?? {};
      return {
        ...s,
        profiles: s.profiles.filter((p) => p.id !== id),
        activeProfileId: s.activeProfileId === id ? null : s.activeProfileId,
        screenTime: { ...s.screenTime, byChild },
      };
    });
  },

  selectProfile(id: string) {
    setState((s) => (s.profiles.some((p) => p.id === id) ? { ...s, activeProfileId: id } : s));
  },

  updateProfileAppearance(id: string, input: Pick<ChildProfile, "name" | "avatar">) {
    const name = input.name.trim();
    if (!name || !AVATARS.includes(input.avatar)) return;
    setState((s) => ({
      ...s,
      profiles: s.profiles.map((profile) => (profile.id === id ? { ...profile, name, avatar: input.avatar, editedAt: Date.now() } : profile)),
    }));
  },

  setCalm(id: string, on: boolean) {
    updateProfile(id, (profile) => (profile.calm === on ? profile : { ...profile, calm: on, editedAt: Date.now() }));
  },

  setLargeText(id: string, on: boolean) {
    updateProfile(id, (profile) => (profile.largeText === on ? profile : { ...profile, largeText: on, editedAt: Date.now() }));
  },

  setSound(id: string, change: Partial<SoundSettings>) {
    updateProfile(id, (profile) => ({ ...profile, sound: { ...DEFAULT_SOUND, ...profile.sound, ...change }, editedAt: Date.now() }));
  },
};
