import { describe, expect, it } from "vitest";

import { downloadActivity } from "./download-activity";

/** A job that runs until its signal aborts, like a pack mid-download. */
function untilAborted(log: string[], name: string) {
  return ({ signal }: { signal: AbortSignal }) =>
    new Promise<string>((resolve) => {
      log.push(`${name} started`);
      signal.addEventListener("abort", () => {
        log.push(`${name} stopped`);
        resolve(`${name} aborted`);
      });
    });
}

describe("downloadActivity", () => {
  it("run skips a second job of the same kind", async () => {
    const log: string[] = [];
    const first = downloadActivity.run("quran", untilAborted(log, "en"));

    await expect(downloadActivity.run("quran", async () => "bn")).resolves.toBeNull();

    downloadActivity.stop("quran");
    await first;
  });

  it("replace stops the running job, waits for it, then starts the new one", async () => {
    const log: string[] = [];
    const first = downloadActivity.run("quran", untilAborted(log, "en"));

    const second = downloadActivity.replace("quran", async () => {
      log.push("bn started");
      return "bn done";
    });

    await expect(second).resolves.toBe("bn done");
    await expect(first).resolves.toBe("en aborted");
    expect(log).toEqual(["en started", "en stopped", "bn started"]);
    expect(downloadActivity.isRunning("quran")).toBe(false);
  });

  it("replace just runs when nothing is running", async () => {
    await expect(downloadActivity.replace("tafseer", async () => 42)).resolves.toBe(42);
  });
});
