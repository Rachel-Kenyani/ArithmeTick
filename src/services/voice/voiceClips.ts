type WordTimes = [word: string, ms: number][];

function loadClips(): { clips: Partial<Record<string, number>>; words: Partial<Record<string, WordTimes>> } {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- the recordings are gitignored, so the clip list may not exist
    const mod = require("../../../assets/voice/clips");
    return { clips: mod.default ?? {}, words: mod.words ?? {} };
  } catch {
    return { clips: {}, words: {} };
  }
}

const loaded = loadClips();
export const VOICE_CLIPS = loaded.clips;
export const VOICE_WORDS = loaded.words;

/** Brijo's greeting, said only at the start of each grade's first level. */
export const GREETING = "opener-2";

export const levelClip = (grade: number, level: number, part: "ask" | "done") =>
  `g${grade}-l${String(level).padStart(2, "0")}-${part}`;
