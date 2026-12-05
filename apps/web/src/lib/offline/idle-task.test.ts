import { afterEach, describe, expect, it, vi } from "vitest";

import { scheduleIdleTask } from "./idle-task";

/**
 * A stand-in `window` whose functions behave like the real ones: called with
 * any `this` but the window, they throw "Illegal invocation".
 */
function fakeWindow({ hasIdleCallback }: { hasIdleCallback: boolean }) {
  const calls: string[] = [];
  const win: Record<string, unknown> = {};

  const native = (name: string, result?: number) =>
    function (this: unknown, ...args: unknown[]) {
      if (this !== win) throw new TypeError("Illegal invocation");
      calls.push(`${name}(${typeof args[0] === "number" ? args[0] : "task"})`);
      return result;
    };

  if (hasIdleCallback) {
    win.requestIdleCallback = native("requestIdleCallback", 7);
    win.cancelIdleCallback = native("cancelIdleCallback");
  }
  win.setTimeout = native("setTimeout", 9);
  win.clearTimeout = native("clearTimeout");

  return { win, calls };
}

describe("scheduleIdleTask", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("cancels an idle callback without losing the window as `this`", () => {
    const { win, calls } = fakeWindow({ hasIdleCallback: true });
    vi.stubGlobal("window", win);

    const cancel = scheduleIdleTask(() => {}, 5000);

    expect(() => cancel()).not.toThrow();
    expect(calls).toEqual(["requestIdleCallback(task)", "cancelIdleCallback(7)"]);
  });

  it("falls back to a timer where there is no requestIdleCallback (Safari)", () => {
    const { win, calls } = fakeWindow({ hasIdleCallback: false });
    vi.stubGlobal("window", win);

    const cancel = scheduleIdleTask(() => {}, 5000);

    expect(() => cancel()).not.toThrow();
    expect(calls).toEqual(["setTimeout(task)", "clearTimeout(9)"]);
  });
});
