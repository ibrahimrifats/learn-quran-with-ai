import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSourceFailover, type FailoverAudio } from "./source-failover";

const PRIMARY = "https://everyayah.com/data/Alafasy_128kbps/001001.mp3";
const BACKUP = "/recitation/Alafasy_128kbps/001001.mp3";

/** A stand-in for <audio>: records every src it is given and lets tests fire events. */
function fakeAudio(play: () => Promise<void> = () => Promise.resolve()) {
  const listeners = new Map<string, () => void>();
  const audio: FailoverAudio & { history: string[]; fire: (type: "error" | "playing") => void } = {
    history: [],
    error: null,
    get src() {
      return this.history.at(-1) ?? "";
    },
    set src(value: string) {
      this.history.push(value);
    },
    play,
    addEventListener: (type, listener) => listeners.set(type, listener),
    fire: (type) => listeners.get(type)?.(),
  };
  return audio;
}

function setup(play?: () => Promise<void>) {
  const audio = fakeAudio(play);
  const onExhausted = vi.fn();
  const onBlocked = vi.fn();
  const failover = createSourceFailover(audio, { startTimeoutMs: 8000, onExhausted, onBlocked });
  return { audio, failover, onExhausted, onBlocked };
}

describe("createSourceFailover", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("plays the primary and never touches the backup when it works", () => {
    const { audio, failover } = setup();
    failover.play([PRIMARY, BACKUP]);
    audio.fire("playing");
    vi.advanceTimersByTime(60_000);

    expect(audio.history).toEqual([PRIMARY]);
  });

  it("switches to the backup when the primary errors", () => {
    const { audio, failover, onExhausted } = setup();
    failover.play([PRIMARY, BACKUP]);
    audio.fire("error");

    expect(audio.history).toEqual([PRIMARY, BACKUP]);
    expect(onExhausted).not.toHaveBeenCalled();
  });

  it("switches to the backup when the primary hangs past the deadline", () => {
    const { audio, failover } = setup();
    failover.play([PRIMARY, BACKUP]);
    vi.advanceTimersByTime(8000);

    expect(audio.history).toEqual([PRIMARY, BACKUP]);
  });

  it("gives the last source unlimited time", () => {
    const { audio, failover, onExhausted } = setup();
    failover.play([PRIMARY, BACKUP]);
    audio.fire("error");
    vi.advanceTimersByTime(60_000);

    expect(audio.history).toEqual([PRIMARY, BACKUP]);
    expect(onExhausted).not.toHaveBeenCalled();
  });

  it("reports failure only after every source failed", () => {
    const { audio, failover, onExhausted } = setup();
    failover.play([PRIMARY, BACKUP]);
    audio.fire("error");
    audio.fire("error");

    expect(onExhausted).toHaveBeenCalledOnce();
  });

  it("ignores events after stop", () => {
    const { audio, failover, onExhausted } = setup();
    failover.play([PRIMARY, BACKUP]);
    failover.stop();
    audio.fire("error");
    vi.advanceTimersByTime(60_000);

    expect(audio.history).toEqual([PRIMARY]);
    expect(onExhausted).not.toHaveBeenCalled();
  });

  it("reports a blocked play without trying the backup", async () => {
    const blocked = Object.assign(new Error("blocked"), { name: "NotAllowedError" });
    const { audio, failover, onBlocked } = setup(() => Promise.reject(blocked));
    failover.play([PRIMARY, BACKUP]);
    await vi.advanceTimersByTimeAsync(0); // let the play() rejection settle
    vi.advanceTimersByTime(60_000);

    expect(onBlocked).toHaveBeenCalledOnce();
    expect(audio.history).toEqual([PRIMARY]);
  });
});
