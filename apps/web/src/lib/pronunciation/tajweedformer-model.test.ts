import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/pronunciation", () => ({ pronunciationConfig: { quranLabKey: "qlk_test" } }));

const create = vi.fn();
vi.mock("@quran-lab/tajweedformer", () => ({ TajweedClient: { create } }));

function stubStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
  return store;
}

/** A fresh module each test: its client and model are page-level singletons. */
async function loadModule() {
  vi.resetModules();
  return import("./tajweedformer-model");
}

async function flushIdle() {
  await vi.runAllTimersAsync();
}

describe("prewarmTajweedModel", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    create.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("creates no SDK client for a visitor who never opened the model", async () => {
    stubStorage();
    const { prewarmTajweedModel } = await loadModule();

    prewarmTajweedModel();
    await flushIdle();

    expect(create).not.toHaveBeenCalled();
  });

  it("opens the model when it opened on this device before", async () => {
    stubStorage({ "noor-model-on-device": "1" });
    const model = {};
    create.mockResolvedValue({
      storage: async () => ({ models: [{ bytes: 55_000_000 }] }),
      prefetch: async () => {},
      model: async () => model,
    });
    vi.stubGlobal("navigator", { onLine: true });
    const { prewarmTajweedModel, isTajweedModelOpen } = await loadModule();

    prewarmTajweedModel();
    await flushIdle();

    expect(create).toHaveBeenCalledOnce();
    expect(isTajweedModelOpen()).toBe(true);
  });

  it("forgets the note when the browser evicted the model", async () => {
    const store = stubStorage({ "noor-model-on-device": "1" });
    create.mockResolvedValue({ storage: async () => ({ models: [] }) });
    const { prewarmTajweedModel } = await loadModule();

    prewarmTajweedModel();
    await flushIdle();

    expect(store.has("noor-model-on-device")).toBe(false);
  });
});

describe("tajweedModelBytes", () => {
  beforeEach(() => create.mockReset());
  afterEach(() => vi.unstubAllGlobals());

  it("answers 0 without an SDK client when the model never opened here", async () => {
    stubStorage();
    const { tajweedModelBytes } = await loadModule();

    await expect(tajweedModelBytes()).resolves.toBe(0);
    expect(create).not.toHaveBeenCalled();
  });

  it("asks the SDK when the model opened on this device before", async () => {
    stubStorage({ "noor-model-on-device": "1" });
    create.mockResolvedValue({ storage: async () => ({ models: [{ bytes: 1_000 }, { bytes: 500 }] }) });
    const { tajweedModelBytes } = await loadModule();

    await expect(tajweedModelBytes()).resolves.toBe(1_500);
  });

  it("asks the SDK while a download is unfinished", async () => {
    stubStorage({ "noor-model-download-pending": "1" });
    create.mockResolvedValue({ storage: async () => ({ models: [{ bytes: 42 }] }) });
    const { tajweedModelBytes } = await loadModule();

    await expect(tajweedModelBytes()).resolves.toBe(42);
  });
});
