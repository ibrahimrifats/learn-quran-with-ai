import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Stand-ins for the browser pieces the warmer touches; records what it asked for. */
function stubBrowser({ saveData = false }: { saveData?: boolean } = {}) {
  const images: string[] = [];
  const fonts: string[] = [];

  vi.stubGlobal(
    "Image",
    class {
      decoding = "";
      set src(value: string) {
        images.push(value);
      }
      decode() {
        return Promise.resolve();
      }
    },
  );
  vi.stubGlobal("document", {
    documentElement: {},
    fonts: { load: (font: string) => (fonts.push(font), Promise.resolve([])) },
  });
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => " '__Crimson_abc' " }));
  vi.stubGlobal("navigator", { connection: { saveData } });
  vi.stubGlobal("window", { setTimeout: (task: () => void) => (task(), 1), clearTimeout: () => {} });

  return { images, fonts };
}

describe("warmBrandAssets", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it("loads the dialog's logo, picture and bold serif", async () => {
    const { images, fonts } = stubBrowser();
    const { warmBrandAssets, DIALOG_LOGO_SRC, NIGHT_SCENE_SRC } = await import("./brand-assets");

    warmBrandAssets("installDialog");

    expect(images).toEqual([DIALOG_LOGO_SRC, NIGHT_SCENE_SRC]);
    expect(fonts).toEqual(["700 1em '__Crimson_abc'"]);
  });

  it("requests each asset once, even when both popups and repeat taps warm it", async () => {
    const { images } = stubBrowser();
    const { warmBrandAssets, NIGHT_SCENE_SRC } = await import("./brand-assets");

    warmBrandAssets("installDialog");
    warmBrandAssets("installDialog");
    warmBrandAssets("tafseerCard");

    expect(images.filter((src) => src === NIGHT_SCENE_SRC)).toHaveLength(1);
  });

  it("skips the idle warm-up under Data Saver, but still warms on intent", async () => {
    const { images } = stubBrowser({ saveData: true });
    const { warmBrandAssets, warmBrandAssetsWhenIdle } = await import("./brand-assets");

    warmBrandAssetsWhenIdle("installDialog");
    expect(images).toEqual([]);

    warmBrandAssets("installDialog");
    expect(images).toHaveLength(2);
  });
});
