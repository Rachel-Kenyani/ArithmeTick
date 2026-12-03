import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";

import {
  GREETING,
  VOICE_CLIPS,
  VOICE_WORDS,
  levelClip,
} from "@/services/voice/voiceClips";
import { joinSpokenNumbers, numberWord } from "./spokenNumbers";

export interface SpokenRange {
  text: string;
  from: number;
  to: number;
}

interface Part {
  id: string;
  from: number;
  to: number;
}

const TICK_MS = 60;

let stopSequence: (() => void) | null = null;
let ticker: ReturnType<typeof setInterval> | null = null;
let run = 0;
let spoken: SpokenRange | null = null;
const listeners = new Set<(range: SpokenRange | null) => void>();

export const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean);

function publish(range: SpokenRange | null) {
  if (
    range === spoken ||
    (range &&
      range.text === spoken?.text &&
      range.from === spoken.from &&
      range.to === spoken.to)
  )
    return;
  spoken = range;
  if (range === null) setInstructing(false);
  listeners.forEach((fn) => fn(range));
}

/**
 * True while Brijo reads an instruction. The play area ignores taps until she finishes, so a tap can't start a second
 * voice over hers. A cap makes sure a lost "finished" event can never lock the game.
 */
let instructing = false;
let instructingCap: ReturnType<typeof setTimeout> | null = null;
const instructingListeners = new Set<() => void>();
const MAX_INSTRUCTING_MS = 15000;

function setInstructing(next: boolean) {
  if (instructingCap) clearTimeout(instructingCap);
  instructingCap = next ? setTimeout(() => setInstructing(false), MAX_INSTRUCTING_MS) : null;
  if (next === instructing) return;
  instructing = next;
  instructingListeners.forEach((fn) => fn());
}

function stopAll() {
  run += 1;
  if (ticker) clearInterval(ticker);
  ticker = null;
  Speech.stop().catch(() => undefined);
  stopSequence?.();
  stopSequence = null;
  publish(null);
}

function norm(word: string) {
  const n = word.toLowerCase() === "zero" ? 0 : numberWord(word);
  return n === null ? word.toLowerCase().replace(/[^a-z0-9]/g, "") : String(n);
}

function wordStarts(shown: string[], spoken: [string, number][]): number[] {
  const heard = joinSpokenNumbers(spoken);
  const a = shown.map(norm);
  const b = heard.map(([w]) => norm(w));
  const lcs = a.map(() => new Array<number>(b.length + 1).fill(0));
  lcs.push(new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] =
        a[i] === b[j]
          ? lcs[i + 1][j + 1] + 1
          : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const starts: (number | null)[] = shown.map(() => null);
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      starts[i++] = heard[j++][1];
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  const end = (heard.at(-1)?.[1] ?? 0) + 400;
  return starts.map((ms, i) => {
    if (ms !== null) return ms;
    let p = i - 1;
    while (p >= 0 && starts[p] === null) p--;
    let n = i + 1;
    while (n < starts.length && starts[n] === null) n++;
    const lo = p >= 0 ? (starts[p] as number) : 0;
    const hi = n < starts.length ? (starts[n] as number) : end;
    return lo + ((hi - lo) * (i - p)) / (n - p);
  });
}

const MIN_WORD_MS = 220;
const HOLD_LAST_MS = 450;

function fitStarts(starts: number[], durationMs: number): number[] {
  if (!durationMs) return starts;
  return starts.map((ms, i) =>
    Math.max(0, Math.min(ms, durationMs - (starts.length - i) * MIN_WORD_MS)),
  );
}

/**
 * Brijo has one voice player for the life of the app, and each clip is loaded into it in turn. Android can only run a
 * handful of audio players at once: opening one per clip (13 for a count to 13) used them all up, and then the voice
 * and the sound effects went silent until the app restarted.
 */
let voicePlayer: AudioPlayer | null = null;
let voiceSubscription: { remove: () => void } | null = null;

function voice(): AudioPlayer {
  voicePlayer ??= createAudioPlayer(null, { keepAudioSessionActive: true });
  return voicePlayer;
}

function quietVoice() {
  voiceSubscription?.remove();
  voiceSubscription = null;
  try {
    voicePlayer?.pause();
  } catch {}
}

/** A status the player sends just after a clip is swapped in can still describe the clip before; this long is ignored. */
const STALE_STATUS_MS = 150;

function playParts(text: string, parts: Part[], ticket: number) {
  const shown = wordsOf(text);
  stopSequence = quietVoice;

  const start = (index: number) => {
    if (ticket !== run) return;
    quietVoice();
    if (index >= parts.length) {
      stopSequence = null;
      return;
    }
    stopSequence = quietVoice;
    const part = parts[index];
    const source = VOICE_CLIPS[part.id];
    if (source === undefined) {
      speak(text, ticket, part.from, part.to, () => start(index + 1));
      return;
    }
    const player = voice();
    const read: number[] = [];
    for (let i = part.from; i < part.to; i++) read.push(i);
    const heard = VOICE_WORDS[part.id];
    const aligned =
      heard?.length && read.length
        ? wordStarts(
            read.map((i) => shown[i]),
            heard,
          )
        : null;
    let finished = false;
    let fitted = false;
    let times = aligned;
    const startedAt = Date.now();

    let first: SpokenRange | null = null;
    if (aligned) {
      first = { text, from: read[0], to: read[0] + 1 };
    } else if (read.length) {
      first = { text, from: part.from, to: part.to };
    }
    if (first) publish(first);

    const finish = () => {
      if (finished || ticket !== run) return;
      finished = true;
      if (ticker) clearInterval(ticker);
      ticker = null;
      if (read.length)
        publish({
          text,
          from: read.at(-1) as number,
          to: (read.at(-1) as number) + 1,
        });
      const last = index === parts.length - 1;
      setTimeout(
        () => {
          if (ticket !== run) return;
          if (last) publish(null);
          start(index + 1);
        },
        last ? HOLD_LAST_MS : 0,
      );
    };

    voiceSubscription = player.addListener("playbackStatusUpdate", (status) => {
      if (ticket !== run || Date.now() - startedAt < STALE_STATUS_MS) return;
      if (status.didJustFinish) finish();
    });
    player.replace(source as number);
    void player.seekTo(0);
    player.play();

    if (aligned) {
      ticker = setInterval(() => {
        if (ticket !== run || finished || !times) return;
        if (!fitted && player.duration > 0) {
          fitted = true;
          times = fitStarts(times, player.duration * 1000);
        }
        const ms = player.currentTime * 1000;
        let w = 0;
        while (w + 1 < times.length && times[w + 1] <= ms) w++;
        publish({ text, from: read[w], to: read[w] + 1 });
      }, TICK_MS);
    }
  };
  start(0);
}

function speak(
  text: string,
  ticket: number,
  from = 0,
  to = wordsOf(text).length,
  then?: () => void,
) {
  const words = wordsOf(text).slice(from, to);
  const line = words.join(" ");
  const offsets: number[] = [];
  let at = 0;
  for (const w of words) {
    at = line.indexOf(w, at);
    offsets.push(at);
    at += w.length;
  }
  const end = () => {
    if (ticket !== run) return;
    if (then) then();
    else publish(null);
  };
  Speech.speak(line, {
    language: "en-GB",
    rate: 0.9,
    pitch: 1.15,
    onBoundary: (ev: { charIndex?: number } | undefined) => {
      if (ticket !== run || ev?.charIndex === undefined) return;
      let w = 0;
      while (w + 1 < offsets.length && offsets[w + 1] <= ev.charIndex) w++;
      publish({ text, from: from + w, to: from + w + 1 });
    },
    onDone: end,
    onStopped: () => {
      if (ticket === run) publish(null);
    },
    onError: end,
  });
}

let voiceOn = true;
const voiceListeners = new Set<() => void>();

function setVoiceOn(next: boolean) {
  if (next === voiceOn) return;
  voiceOn = next;
  if (!next) stopAll();
  voiceListeners.forEach((fn) => fn());
}

function say(text: string, parts: Part[], force = false, instruction = false) {
  if (!voiceOn && !force) return;
  stopAll();
  setInstructing(instruction);
  try {
    const playable = parts.filter(
      (p) => VOICE_CLIPS[p.id] !== undefined || p.to > p.from,
    );
    if (playable.some((p) => VOICE_CLIPS[p.id] !== undefined)) {
      playParts(text, playable, run);
    } else {
      speak(text, run);
    }
  } catch {}
}

export const narration = {
  story(text: string, grade: number, level: number, force = false) {
    say(
      text,
      [
        // Only the first level of a grade gets a greeting; the rest go straight to the instruction.
        ...(level === 1 ? [{ id: GREETING, from: 0, to: 0 }] : []),
        { id: levelClip(grade, level, "ask"), from: 0, to: wordsOf(text).length },
      ],
      force,
      true,
    );
  },
  done(line: string, grade: number, level: number) {
    say(line, [{ id: levelClip(grade, level, "done"), from: 0, to: wordsOf(line).length }]);
  },
  prompt(text: string, clipId: string) {
    say(text, [{ id: clipId, from: 0, to: wordsOf(text).length }], false, true);
  },
  replay(text: string, clipId: string) {
    say(text, [{ id: clipId, from: 0, to: wordsOf(text).length }], true, true);
  },
  number(n: number) {
    say(String(n), [{ id: `num-${n}`, from: 0, to: 1 }]);
  },
  /** Counts aloud, each number starting only when the one before has finished, so none is cut short. */
  count(numbers: number[]) {
    say(
      numbers.join(" "),
      numbers.map((n, i) => ({ id: `num-${n}`, from: i, to: i + 1 })),
    );
  },
  quest(
    story: string,
    steps: string,
    grade: number,
    level: number,
    task: string,
    force = false,
  ) {
    const split = wordsOf(story).length;
    const text = `${story} ${steps}`;
    say(
      text,
      [
        { id: levelClip(grade, level, "ask"), from: 0, to: split },
        { id: `quest-${task}`, from: split, to: wordsOf(text).length },
      ],
      force,
      true,
    );
  },
  stop: stopAll,
  subscribe(fn: (range: SpokenRange | null) => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  current: () => spoken,
  setVoiceOn,
  isVoiceOn: () => voiceOn,
  isInstructing: () => instructing,
  subscribeInstructing(fn: () => void) {
    instructingListeners.add(fn);
    return () => {
      instructingListeners.delete(fn);
    };
  },
  subscribeVoice(fn: () => void) {
    voiceListeners.add(fn);
    return () => {
      voiceListeners.delete(fn);
    };
  },
};
