import { createAudioPlayer } from "expo-audio";

import { narration } from "@/services/voice/narration";

type StatusListener = (status: { didJustFinish?: boolean }) => void;

const mockLoads: string[] = [];
let mockListeners: StatusListener[] = [];

// Jest moves these above the imports. The recordings are gitignored, so CI has none: this stand-in list lets the test
// run anywhere.
jest.mock("@/services/voice/voiceClips", () => ({
  VOICE_CLIPS: Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`num-${i + 1}`, `num-${i + 1}`])),
  VOICE_WORDS: {},
  GREETING: "opener-2",
  levelClip: (grade: number, level: number, part: string) => `g${grade}-l${String(level).padStart(2, "0")}-${part}`,
}));
jest.mock("expo-audio", () => ({
  createAudioPlayer: jest.fn(() => ({
    play: jest.fn(),
    pause: jest.fn(),
    seekTo: jest.fn(() => Promise.resolve()),
    replace: (source: string) => mockLoads.push(source),
    duration: 0.8,
    currentTime: 0,
    addListener: (_event: string, fn: StatusListener) => {
      mockListeners.push(fn);
      return { remove: () => (mockListeners = mockListeners.filter((l) => l !== fn)) };
    },
  })),
}));
jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn(() => Promise.resolve()) }));

function finishClip() {
  jest.advanceTimersByTime(200);
  mockListeners.forEach((fn) => fn({ didJustFinish: true }));
  jest.advanceTimersByTime(1);
}

describe("counting aloud", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("counts to 13 through one voice player, loading each number only when the last has finished", () => {
    narration.count(Array.from({ length: 13 }, (_, i) => i + 1));
    expect(mockLoads).toEqual(["num-1"]);
    for (let n = 2; n <= 13; n++) {
      finishClip();
      expect(mockLoads.at(-1)).toBe(`num-${n}`);
    }
    expect(createAudioPlayer).toHaveBeenCalledTimes(1);
  });
});
