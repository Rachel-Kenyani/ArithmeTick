import * as Speech from "expo-speech";

import { narration, type SpokenRange } from "@/services/voice/narration";
import { joinSpokenNumbers, numberWord } from "@/services/voice/spokenNumbers";

type StatusListener = (status: { didJustFinish?: boolean }) => void;

/** The clips loaded into Brijo's one voice player, in order. */
const mockLoads: string[] = [];
let mockListeners: StatusListener[] = [];
const mockVoicePlayer = { pause: jest.fn(), currentTime: 0, duration: 2 };

// Jest moves these above the imports. The recordings are gitignored, so CI has none: this stand-in list lets the
// tests run anywhere, and each "source" is the clip name so a test can see what was loaded.
jest.mock("@/services/voice/voiceClips", () => ({
  VOICE_CLIPS: {
    "num-50": "num-50",
    "num-49": "num-49",
    "num-48": "num-48",
    "opener-2": "opener-2",
    "g2-l01-ask": "g2-l01-ask",
    "g2-l02-ask": "g2-l02-ask",
    "g2-l02-done": "g2-l02-done",
    "pv-pack": "pv-pack",
    "g3-l12-ask": "g3-l12-ask",
    "quest-treasureWalk": "quest-treasureWalk",
  },
  VOICE_WORDS: {
    "g2-l02-done": [
      ["You", 0],
      ["counted", 300],
      ["back", 600],
      ["from", 900],
      ["fifty", 1200],
    ],
  },
  GREETING: "opener-2",
  levelClip: (grade: number, level: number, part: string) => `g${grade}-l${String(level).padStart(2, "0")}-${part}`,
}));
jest.mock("expo-audio", () => ({
  createAudioPlayer: jest.fn(() =>
    Object.assign(mockVoicePlayer, {
      play: jest.fn(),
      seekTo: jest.fn(() => Promise.resolve()),
      replace: (source: string) => mockLoads.push(source),
      addListener: (_event: string, fn: StatusListener) => {
        mockListeners.push(fn);
        return { remove: () => (mockListeners = mockListeners.filter((l) => l !== fn)) };
      },
    }),
  ),
}));
jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn(() => Promise.resolve()) }));

const speak = Speech.speak as jest.Mock;

function finishClip() {
  jest.advanceTimersByTime(200);
  mockListeners.forEach((fn) => fn({ didJustFinish: true }));
  jest.advanceTimersByTime(1);
}

function heard(): (SpokenRange | null)[] {
  const ranges: (SpokenRange | null)[] = [];
  narration.subscribe((range) => ranges.push(range));
  return ranges;
}

beforeEach(() => {
  jest.useFakeTimers();
  mockLoads.length = 0;
  mockVoicePlayer.currentTime = 0;
  mockVoicePlayer.pause.mockClear();
  speak.mockClear();
  narration.setVoiceOn(true);
});

afterEach(() => {
  narration.stop();
  jest.useRealTimers();
});

describe("narration.count", () => {
  it("mockLoads each number only after the one before has finished, so no number is cut short", () => {
    narration.count([50, 49, 48]);
    expect(mockLoads).toEqual(["num-50"]);
    finishClip();
    expect(mockLoads).toEqual(["num-50", "num-49"]);
    finishClip();
    expect(mockLoads).toEqual(["num-50", "num-49", "num-48"]);
  });

  it("ignores a stale 'finished' sent just after a clip is swapped in", () => {
    narration.count([50, 49]);
    mockListeners.forEach((fn) => fn({ didJustFinish: true }));
    jest.advanceTimersByTime(1);
    expect(mockLoads).toEqual(["num-50"]);
  });
});

describe("narration.story", () => {
  it("greets only on the first level of a grade", () => {
    narration.story("Make thirty-four.", 2, 1);
    expect(mockLoads).toEqual(["opener-2"]);
    finishClip();
    expect(mockLoads).toEqual(["opener-2", "g2-l01-ask"]);

    mockLoads.length = 0;
    narration.story("Count back from fifty.", 2, 2);
    expect(mockLoads).toEqual(["g2-l02-ask"]);
  });

  it("stays quiet when voice is off, unless the child asks to hear it", () => {
    narration.setVoiceOn(false);
    narration.story("Count back from fifty.", 2, 2);
    expect(mockLoads).toHaveLength(0);

    narration.story("Count back from fifty.", 2, 2, true);
    expect(mockLoads).toEqual(["g2-l02-ask"]);
  });

  it("stops what is playing when voice is turned off", () => {
    narration.story("Count back from fifty.", 2, 2);
    narration.setVoiceOn(false);
    expect(mockVoicePlayer.pause).toHaveBeenCalled();
    expect(narration.isVoiceOn()).toBe(false);
  });
});

describe("word highlighting", () => {
  it("lights each word as Brijo says it, then clears", () => {
    const ranges = heard();
    narration.done("You counted back from fifty", 2, 2);
    expect(ranges.at(-1)).toEqual({ text: "You counted back from fifty", from: 0, to: 1 });

    mockVoicePlayer.currentTime = 0.95;
    jest.advanceTimersByTime(60);
    expect(ranges.at(-1)).toEqual({ text: "You counted back from fifty", from: 3, to: 4 });

    finishClip();
    jest.advanceTimersByTime(500);
    expect(ranges.at(-1)).toBeNull();
    expect(narration.current()).toBeNull();
  });
});

describe("narration without a recording", () => {
  it("stays silent rather than using the phone's voice", () => {
    const ranges = heard();
    narration.prompt("Tap a crate", "missing-clip");
    expect(speak).not.toHaveBeenCalled();
    expect(mockLoads).toHaveLength(0);
    expect(ranges.at(-1) ?? null).toBeNull();
    jest.advanceTimersByTime(1000);
    expect(narration.isInstructing()).toBe(false);
  });

  it("skips a number that has no recording", () => {
    narration.number(17);
    expect(speak).not.toHaveBeenCalled();
    expect(mockLoads).toHaveLength(0);
  });

  it("plays the recorded parts of a line and skips the rest", () => {
    narration.quest("This is the last stop!", "Hide a treasure.", 3, 12, "missingTask");
    finishClip();
    expect(mockLoads).toEqual(["g3-l12-ask"]);
  });
});

describe("narration.quest", () => {
  it("plays the level's story, then the activity steps", () => {
    narration.quest("This is the last stop!", "Hide a treasure.", 3, 12, "treasureWalk");
    finishClip();
    expect(mockLoads).toEqual(["g3-l12-ask", "quest-treasureWalk"]);
  });
});

describe("narration.replay", () => {
  it("plays a prompt again even with voice off", () => {
    narration.setVoiceOn(false);
    narration.replay("Tap or drag a tomato", "pv-pack");
    expect(mockLoads).toEqual(["pv-pack"]);
  });
});

describe("spoken numbers", () => {
  it("reads number words", () => {
    expect(numberWord("thirteen")).toBe(13);
    expect(numberWord("Forty-two!")).toBe(42);
    expect(numberWord("fifty")).toBe(50);
    expect(numberWord("mango")).toBeNull();
  });

  it("joins hundreds the speech engine splits into words", () => {
    expect(
      joinSpokenNumbers([
        ["two", 0],
        ["hundred", 200],
        ["and", 400],
        ["forty-three", 500],
        ["mangoes", 900],
      ]),
    ).toEqual([
      ["243", 0],
      ["mangoes", 900],
    ]);
    expect(
      joinSpokenNumbers([
        ["one", 0],
        ["hundred", 200],
      ]),
    ).toEqual([["100", 0]]);
    expect(joinSpokenNumbers([["twelve", 0]])).toEqual([["12", 0]]);
  });
});

describe("narration.isInstructing", () => {
  it("is on while an instruction plays and off once Brijo finishes", () => {
    narration.prompt("Tap or drag a tomato", "pv-pack");
    expect(narration.isInstructing()).toBe(true);
    finishClip();
    jest.advanceTimersByTime(500);
    expect(narration.isInstructing()).toBe(true);
    jest.advanceTimersByTime(1000);
    expect(narration.isInstructing()).toBe(false);
  });

  it("stays on through the greeting before a level's instruction", () => {
    narration.story("Make thirty-four.", 2, 1);
    finishClip();
    expect(narration.isInstructing()).toBe(true);
  });

  it("is on while counting, so a count isn't cut short by a tap", () => {
    narration.count([50, 49]);
    expect(narration.isInstructing()).toBe(true);
  });

  it("doesn't pass a finishing line's end to a count started as that line ends", () => {
    const seen: (SpokenRange | null)[] = [];
    const stop = narration.subscribe((range) => {
      if (range === null && seen.length === 0) {
        narration.count([50]);
        narration.subscribe((r) => seen.push(r));
      }
    });
    narration.prompt("Tap or drag a tomato", "pv-pack");
    finishClip();
    jest.advanceTimersByTime(500);
    stop();
    expect(seen).not.toContain(null);
  });

  it("turns itself off if a finish never arrives", () => {
    narration.prompt("Tap or drag a tomato", "pv-pack");
    jest.advanceTimersByTime(15000);
    expect(narration.isInstructing()).toBe(false);
  });
});
