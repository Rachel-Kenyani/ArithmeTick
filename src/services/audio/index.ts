import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";

import { shouldPlay } from "@/services/audio/calmSounds";
import { HOLD_STEPS, SFX_ASSETS, type SfxName } from "@/services/audio/sfxAssets";

/**
 * Sound-effect players kept ready, newest last. Android allows only so many audio players at once; with one per sound
 * (29, including 10 hold ticks) Brijo's voice ran out of room and went silent. At most six are ever made: when a new
 * sound is needed, the oldest player is loaded with it instead of being closed, since closing and opening players
 * while counting left Android short of players too.
 */
const players = new Map<SfxName, AudioPlayer>();
const MAX_SFX_PLAYERS = 6;

function playerFor(name: SfxName): AudioPlayer {
  const cached = players.get(name);
  if (cached) {
    players.delete(name);
    players.set(name, cached);
    return cached;
  }
  if (players.size >= MAX_SFX_PLAYERS) {
    const [oldest, reused] = players.entries().next().value as [SfxName, AudioPlayer];
    players.delete(oldest);
    reused.replace(SFX_ASSETS[name]);
    players.set(name, reused);
    return reused;
  }
  const created = createAudioPlayer(SFX_ASSETS[name], { keepAudioSessionActive: true });
  players.set(name, created);
  return created;
}
let muted = false;
let calm = false;

/** Turns calm mode's quieter sounds on or off for the child playing now. */
export function setCalmSounds(on: boolean) {
  calm = on;
}
let modeSet = false;
const listeners = new Set<(muted: boolean) => void>();

function play(name: SfxName) {
  if (!shouldPlay(name, { muted, calm })) return;
  if (!modeSet) {
    modeSet = true;
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }
  try {
    const p = playerFor(name);
    void p.seekTo(0);
    p.play();
  } catch {
  }
}

const PENTA_STEPS = 10;

export const sfx = {
  click: () => play("click"),
  pickup: () => play("pickup"),
  snap: (slotIndex = 0) => play(`snap${Math.max(0, slotIndex) % PENTA_STEPS}` as SfxName),
  release: () => play("release"),
  boing: () => play("boing"),
  nudge: () => play("nudge"),
  palShimmer: () => play("palShimmer"),
  groupPulse: () => play("groupPulse"),
  bundle: () => play("bundle"),
  solved: () => play("solved"),
  celebrate: () => play("celebrate"),
  sparkle: () => play("sparkle"),
  clap: () => play("clap"),
  holdTick: (progress: number) => {
    const p = Math.min(1, Math.max(0, progress));
    play(`holdTick${Math.round(p * (HOLD_STEPS - 1))}` as SfxName);
  },
  pause: () => play("pause"),
};

export function setMuted(next: boolean) {
  if (next === muted) return;
  muted = next;
  listeners.forEach((fn) => fn(muted));
}

export function isMuted() {
  return muted;
}

export function subscribeMuted(fn: (muted: boolean) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function unlockAudio() {}
