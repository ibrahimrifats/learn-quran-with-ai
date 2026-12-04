/** Sample rate the learner's recording is stored at: clear speech, a quarter of 48 kHz's memory. */
export const RECORDING_SAMPLE_RATE = 24_000;

const HEADER_BYTES = 44;

function writeAscii(view: DataView, offset: number, text: string) {
  for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index));
}

/**
 * 16-bit mono PCM WAV. Channels are averaged into one.
 *
 * Why WAV: MediaRecorder's WebM (Chrome, Firefox) has no duration in its
 * header, so desktop browsers cannot seek in it reliably. A WAV header states
 * the length, so every browser can seek to an ayah's clip.
 *
 * Cost: O(n · c) time for n samples and c channels; 2 bytes per sample.
 */
export function encodeWav(channels: Float32Array[], sampleRate: number): ArrayBuffer {
  const length = channels[0]?.length ?? 0;
  const buffer = new ArrayBuffer(HEADER_BYTES + length * 2);
  const view = new DataView(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + length * 2, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(view, 36, "data");
  view.setUint32(40, length * 2, true);

  for (let index = 0; index < length; index += 1) {
    let sample = 0;
    for (const channel of channels) sample += channel[index];
    sample = Math.max(-1, Math.min(1, sample / channels.length));
    view.setInt16(HEADER_BYTES + index * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }

  return buffer;
}
