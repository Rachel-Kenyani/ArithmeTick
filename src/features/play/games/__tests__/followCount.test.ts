import { followCount } from "../number-track/followCount";
import type { SpokenRange } from "@/services/voice/narration";

function fakeVoice() {
  let listener: ((range: SpokenRange | null) => void) | null = null;
  return {
    subscribe: (fn: (range: SpokenRange | null) => void) => {
      listener = fn;
      return () => {
        listener = null;
      };
    },
    say: (range: SpokenRange | null) => listener?.(range),
    listening: () => listener !== null,
  };
}

describe("followCount", () => {
  const run = [130, 140, 150];
  const text = "130 140 150";

  it("lights each stone as Brijo reaches its number, then finishes once", () => {
    const voice = fakeVoice();
    const lit: number[] = [];
    const done = jest.fn();
    followCount(run, voice.subscribe, (i) => lit.push(i), done);
    voice.say({ text, from: 0, to: 1 });
    voice.say({ text, from: 0, to: 1 });
    voice.say({ text, from: 1, to: 2 });
    expect(lit).toEqual([0, 1]);
    voice.say({ text, from: 2, to: 3 });
    voice.say(null);
    voice.say(null);
    expect(lit).toEqual([0, 1, 2]);
    expect(done).toHaveBeenCalledTimes(1);
    expect(voice.listening()).toBe(false);
  });

  it("catches up when a word report is skipped", () => {
    const voice = fakeVoice();
    const lit: number[] = [];
    followCount(run, voice.subscribe, (i) => lit.push(i), jest.fn());
    voice.say({ text, from: 2, to: 3 });
    expect(lit).toEqual([0, 1, 2]);
  });

  it("ignores a clear before the count starts, and finishes if Brijo moves on to another line", () => {
    const voice = fakeVoice();
    const done = jest.fn();
    followCount(run, voice.subscribe, jest.fn(), done);
    voice.say(null);
    expect(done).not.toHaveBeenCalled();
    voice.say({ text, from: 0, to: 1 });
    voice.say({ text: "What number comes next?", from: 0, to: 1 });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("can be stopped without finishing", () => {
    const voice = fakeVoice();
    const done = jest.fn();
    const follower = followCount(run, voice.subscribe, jest.fn(), done);
    follower.stop();
    voice.say({ text, from: 0, to: 1 });
    expect(done).not.toHaveBeenCalled();
    expect(follower.hasBegun()).toBe(false);
  });
});
