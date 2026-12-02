import * as Speech from "expo-speech";

import { narration, type SpokenRange } from "@/services/voice/narration";
import { joinSpokenNumbers, numberWord } from "@/services/voice/spokenNumbers";

type StatusListener = (status: { isLoaded?: boolean; didJustFinish?: boolean }) => void;
type FakePlayer = {
  id: string;
  play: jest.Mock;
  pause: jest.Mock;
  remove: jest.Mock;
  duration: number;
  currentTime: number;
  isLoaded: boolean;
  load: () => void;
  finish: () => void;
};

const players: FakePlayer[] = [];

// Jest moves these above the imports. The recordings are gitignored, so CI has none: this stand-in list lets the
// tests run anywhere, and its "source" numbers name each clip so a test can tell the players apart.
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
  createAudioPlayer: jest.fn((source: string) => {
    let listener: StatusListener = () => {};
    const player = {
      id: source,
      play: jest.fn(),
      pause: jest.fn(),
      remove: jest.fn(),
      duration: 2,
      currentTime: 0,
      isLoaded: false,
      addListener: (_event: string, fn: StatusListener) => {
        listener = fn;
      },
      load: () => listener({ isLoaded: true }),
      finish: () => listener({ isLoaded: true, didJustFinish: true }),
    };
    players.push(player);
    return player;
  }),
}));
jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn(() => Promise.resolve()) }));

const speak = Speech.speak as jest.Mock;

function heard(): (SpokenRange | null)[] {
  const ranges: (SpokenRange | null)[] = [];
  narration.subscribe((range) => ranges.push(range));
  return ranges;
}

beforeEach(() => {
  jest.useFakeTimers();
  players.length = 0;
  speak.mockClear();
  narration.setVoiceOn(true);
});

afterEach(() => {
  narration.stop();
  jest.useRealTimers();
});

describe("narration.count", () => {
  it("starts each number only after the one before has finished, so no number is cut short", () => {
    narration.count([50, 49, 48]);
    expect(players.map((p) => p.id)).toEqual(["num-50", "num-49", "num-48"]);
    players[0].load();
    expect(players[0].play).toHaveBeenCalled();

    players[1].load();
    expect(players[1].play).not.toHaveBeenCalled();

    players[0].finish();
    jest.runOnlyPendingTimers();
    players[1].load();
    expect(players[1].play).toHaveBeenCalled();
    expect(players[0].pause).not.toHaveBeenCalled();
  });

  it("lets go of every player once the last number ends", () => {
    narration.count([50, 49]);
    players[0].load();
    players[0].finish();
    jest.runOnlyPendingTimers();
    players[1].load();
    players[1].finish();
    jest.runAllTimers();
    expect(players.every((p) => p.remove.mock.calls.length > 0)).toBe(true);
  });
});

describe("narration.story", () => {
  it("greets only on the first level of a grade", () => {
    narration.story("Make thirty-four.", 2, 1);
    expect(players.map((p) => p.id)).toEqual(["opener-2", "g2-l01-ask"]);

    players.length = 0;
    narration.story("Count back from fifty.", 2, 2);
    expect(players.map((p) => p.id)).toEqual(["g2-l02-ask"]);
  });

  it("stays quiet when voice is off, unless the child asks to hear it", () => {
    narration.setVoiceOn(false);
    narration.story("Count back from fifty.", 2, 2);
    expect(players).toHaveLength(0);

    narration.story("Count back from fifty.", 2, 2, true);
    expect(players).toHaveLength(1);
  });

  it("stops what is playing when voice is turned off", () => {
    narration.story("Count back from fifty.", 2, 2);
    narration.setVoiceOn(false);
    expect(players[0].pause).toHaveBeenCalled();
    expect(narration.isVoiceOn()).toBe(false);
  });
});

describe("word highlighting", () => {
  it("lights each word as Brijo says it, then clears", () => {
    const ranges = heard();
    narration.done("You counted back from fifty", 2, 2);
    players[0].load();
    expect(ranges.at(-1)).toEqual({ text: "You counted back from fifty", from: 0, to: 1 });

    players[0].currentTime = 0.95;
    jest.advanceTimersByTime(60);
    expect(ranges.at(-1)).toEqual({ text: "You counted back from fifty", from: 3, to: 4 });

    players[0].finish();
    jest.runAllTimers();
    expect(ranges.at(-1)).toBeNull();
    expect(narration.current()).toBeNull();
  });
});

describe("narration without a recording", () => {
  it("falls back to the phone's voice and highlights the words it reaches", () => {
    const ranges = heard();
    narration.prompt("Tap a crate", "missing-clip");
    expect(speak).toHaveBeenCalledWith("Tap a crate", expect.anything());
    const options = speak.mock.calls[0][1];
    options.onBoundary({ charIndex: 4 });
    expect(ranges.at(-1)).toEqual({ text: "Tap a crate", from: 1, to: 2 });
    options.onDone();
    expect(ranges.at(-1)).toBeNull();
  });

  it("says a number aloud even when that number has no clip", () => {
    narration.number(17);
    expect(speak).toHaveBeenCalledWith("17", expect.anything());
  });
});

describe("narration.quest", () => {
  it("plays the level's story, then the activity steps", () => {
    narration.quest("This is the last stop!", "Hide a treasure.", 3, 12, "treasureWalk");
    expect(players.map((p) => p.id)).toEqual(["g3-l12-ask", "quest-treasureWalk"]);
  });
});

describe("narration.replay", () => {
  it("plays a prompt again even with voice off", () => {
    narration.setVoiceOn(false);
    narration.replay("Tap or drag a tomato", "pv-pack");
    expect(players.map((p) => p.id)).toEqual(["pv-pack"]);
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
