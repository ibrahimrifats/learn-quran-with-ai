import { describe, expect, it } from "vitest";

import { encodeWav } from "./wav-encoder";

const ascii = (view: DataView, offset: number, length: number) =>
  String.fromCharCode(...Array.from({ length }, (_, index) => view.getUint8(offset + index)));

describe("encodeWav", () => {
  it("writes a mono 16-bit PCM header with the right sizes", () => {
    const view = new DataView(encodeWav([new Float32Array(10)], 24_000));

    expect(ascii(view, 0, 4)).toBe("RIFF");
    expect(ascii(view, 8, 4)).toBe("WAVE");
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(24_000);
    expect(view.getUint16(34, true)).toBe(16);
    expect(view.getUint32(40, true)).toBe(20);
    expect(view.byteLength).toBe(44 + 20);
  });

  it("averages channels and clamps samples to the 16-bit range", () => {
    const left = new Float32Array([1, -1, 0.5, 2]);
    const right = new Float32Array([1, -1, -0.5, 2]);
    const view = new DataView(encodeWav([left, right], 8_000));

    expect(view.getInt16(44, true)).toBe(0x7fff);
    expect(view.getInt16(46, true)).toBe(-0x8000);
    expect(view.getInt16(48, true)).toBe(0);
    expect(view.getInt16(50, true)).toBe(0x7fff);
  });

  it("handles an empty recording", () => {
    expect(encodeWav([], 24_000).byteLength).toBe(44);
  });
});
