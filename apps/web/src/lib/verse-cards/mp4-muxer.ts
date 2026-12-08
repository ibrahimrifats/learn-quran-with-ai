/**
 * Minimal, zero-dependency ISO BMFF (.mp4) muxer for WebCodecs H.264 + AAC.
 *
 * Produces a standard fast-start MP4 (`ftyp` + `moov` + `mdat`) with `isom`,
 * `iso2`, `avc1`, `mp41` brands so the exported video plays natively in iOS
 * Photos, Android Gallery, Safari, Chrome, and social platforms.
 */

export interface VideoSample {
  data: Uint8Array;
  /** Presentation timestamp in microseconds. */
  timestampUs: number;
  /** Sample duration in microseconds. */
  durationUs: number;
  isKeyframe: boolean;
}

export interface AudioSample {
  data: Uint8Array;
  timestampUs: number;
  durationUs: number;
}

export interface Mp4MuxerConfig {
  width: number;
  height: number;
  /** H.264 AVCDecoderConfigurationRecord bytes from WebCodecs decoderConfig.description. */
  videoDescription: Uint8Array;
  audio?: {
    sampleRate: number;
    channelCount: number;
    /** AAC AudioSpecificConfig bytes from WebCodecs decoderConfig.description. */
    description: Uint8Array;
  };
}

const VIDEO_TIMESCALE = 90_000;

function concat(parts: readonly Uint8Array[]): Uint8Array {
  let total = 0;
  for (const part of parts) total += part.byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return out;
}

function u16(v: number): Uint8Array {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, v);
  return b;
}

function u32(v: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, v >>> 0);
  return b;
}

function fourcc(s: string): Uint8Array {
  return new Uint8Array([s.charCodeAt(0), s.charCodeAt(1), s.charCodeAt(2), s.charCodeAt(3)]);
}

function box(type: string, ...payloads: Uint8Array[]): Uint8Array {
  const body = concat(payloads);
  return concat([u32(8 + body.byteLength), fourcc(type), body]);
}

function fullBox(type: string, version: number, flags: number, ...payloads: Uint8Array[]): Uint8Array {
  const header = new Uint8Array(4);
  header[0] = version;
  header[1] = (flags >> 16) & 0xff;
  header[2] = (flags >> 8) & 0xff;
  header[3] = flags & 0xff;
  return box(type, header, ...payloads);
}

const IDENTITY_MATRIX = concat([
  u32(0x00010000), u32(0), u32(0),
  u32(0), u32(0x00010000), u32(0),
  u32(0), u32(0), u32(0x40000000),
]);

function buildFtyp(): Uint8Array {
  return box("ftyp", fourcc("isom"), u32(0x200), fourcc("isom"), fourcc("iso2"), fourcc("avc1"), fourcc("mp41"));
}

function buildMvhd(durationMs: number, nextTrackId: number): Uint8Array {
  return fullBox(
    "mvhd",
    0,
    0,
    u32(0), // creation_time
    u32(0), // modification_time
    u32(1000), // timescale (ms)
    u32(Math.max(1, Math.round(durationMs))),
    u32(0x00010000), // rate 1.0
    u16(0x0100), // volume 1.0
    new Uint8Array(10), // reserved
    IDENTITY_MATRIX,
    new Uint8Array(24), // pre_defined
    u32(nextTrackId),
  );
}

function buildStts(durations: readonly number[]): Uint8Array {
  // Run-length encode consecutive equal sample durations.
  const entries: { count: number; delta: number }[] = [];
  for (const delta of durations) {
    const last = entries.at(-1);
    if (last && last.delta === delta) last.count += 1;
    else entries.push({ count: 1, delta });
  }
  const parts: Uint8Array[] = [u32(entries.length)];
  for (const entry of entries) {
    parts.push(u32(entry.count), u32(entry.delta));
  }
  return fullBox("stts", 0, 0, ...parts);
}

function buildStsz(sizes: readonly number[]): Uint8Array {
  const parts: Uint8Array[] = [u32(0), u32(sizes.length)];
  for (const size of sizes) parts.push(u32(size));
  return fullBox("stsz", 0, 0, ...parts);
}

function buildStsc(sampleCount: number): Uint8Array {
  // One sample per chunk for simplicity and exact offsets.
  return fullBox("stsc", 0, 0, u32(sampleCount > 0 ? 1 : 0), ...(sampleCount > 0 ? [u32(1), u32(1), u32(1)] : []));
}

function buildStco(offsets: readonly number[]): Uint8Array {
  const parts: Uint8Array[] = [u32(offsets.length)];
  for (const offset of offsets) parts.push(u32(offset));
  return fullBox("stco", 0, 0, ...parts);
}

function buildStss(keyframeIndices1Based: readonly number[]): Uint8Array {
  const parts: Uint8Array[] = [u32(keyframeIndices1Based.length)];
  for (const idx of keyframeIndices1Based) parts.push(u32(idx));
  return fullBox("stss", 0, 0, ...parts);
}

function buildEsds(audioSpecificConfig: Uint8Array): Uint8Array {
  const ascLen = audioSpecificConfig.byteLength;
  const decConfigLen = 13 + 2 + ascLen;
  const esLen = 3 + 2 + decConfigLen + 3;
  const payload = concat([
    new Uint8Array([0x03, esLen, 0x00, 0x01, 0x00]), // ES_Descriptor
    new Uint8Array([
      0x04,
      decConfigLen,
      0x40, // MPEG-4 Audio
      0x15, // streamType = audio
      0x00,
      0x00,
      0x00, // bufferSizeDB
      0x00,
      0x02,
      0x00,
      0x00, // maxBitrate
      0x00,
      0x02,
      0x00,
      0x00, // avgBitrate
    ]),
    new Uint8Array([0x05, ascLen]),
    audioSpecificConfig,
    new Uint8Array([0x06, 0x01, 0x02]), // SLConfigDescriptor
  ]);
  return fullBox("esds", 0, 0, payload);
}

function buildDinf(): Uint8Array {
  const url = fullBox("url ", 0, 1);
  return box("dinf", fullBox("dref", 0, 0, u32(1), url));
}

function buildVideoTrack(
  trackId: number,
  width: number,
  height: number,
  videoDescription: Uint8Array,
  samples: readonly VideoSample[],
  chunkOffsets: readonly number[],
  movieDurationMs: number,
): Uint8Array {
  const durations = samples.map((s) => Math.max(1, Math.round((s.durationUs * VIDEO_TIMESCALE) / 1_000_000)));
  const totalTicks = durations.reduce((sum, d) => sum + d, 0);
  const sizes = samples.map((s) => s.data.byteLength);
  const keyframes = samples.flatMap((s, i) => (s.isKeyframe ? [i + 1] : []));

  const tkhd = fullBox(
    "tkhd",
    0,
    3, // enabled + in_movie
    u32(0),
    u32(0),
    u32(trackId),
    u32(0),
    u32(Math.max(1, Math.round(movieDurationMs))),
    new Uint8Array(8),
    u16(0),
    u16(0),
    u16(0),
    u16(0),
    IDENTITY_MATRIX,
    u32(width << 16),
    u32(height << 16),
  );

  const mdhd = fullBox("mdhd", 0, 0, u32(0), u32(0), u32(VIDEO_TIMESCALE), u32(Math.max(1, totalTicks)), u16(0x55c4), u16(0));
  const hdlr = fullBox("hdlr", 0, 0, u32(0), fourcc("vide"), new Uint8Array(12), new TextEncoder().encode("VideoHandler\0"));
  const vmhd = fullBox("vmhd", 0, 1, new Uint8Array(8));

  const avc1 = box(
    "avc1",
    new Uint8Array(6),
    u16(1), // data_reference_index
    new Uint8Array(16),
    u16(width),
    u16(height),
    u32(0x00480000), // horizresolution 72 dpi
    u32(0x00480000), // vertresolution 72 dpi
    u32(0),
    u16(1), // frame_count
    new Uint8Array(32), // compressorname
    u16(0x0018), // depth 24
    u16(0xffff),
    box("avcC", videoDescription),
  );

  const stbl = box(
    "stbl",
    fullBox("stsd", 0, 0, u32(1), avc1),
    buildStts(durations),
    buildStss(keyframes.length > 0 ? keyframes : [1]),
    buildStsc(samples.length),
    buildStsz(sizes),
    buildStco(chunkOffsets),
  );

  return box("trak", tkhd, box("mdia", mdhd, hdlr, box("minf", vmhd, buildDinf(), stbl)));
}

function buildAudioTrack(
  trackId: number,
  sampleRate: number,
  channelCount: number,
  audioDescription: Uint8Array,
  samples: readonly AudioSample[],
  chunkOffsets: readonly number[],
  movieDurationMs: number,
): Uint8Array {
  const durations = samples.map((s) => Math.max(1, Math.round((s.durationUs * sampleRate) / 1_000_000)));
  const totalTicks = durations.reduce((sum, d) => sum + d, 0);
  const sizes = samples.map((s) => s.data.byteLength);

  const tkhd = fullBox(
    "tkhd",
    0,
    3,
    u32(0),
    u32(0),
    u32(trackId),
    u32(0),
    u32(Math.max(1, Math.round(movieDurationMs))),
    new Uint8Array(8),
    u16(0),
    u16(0),
    u16(0x0100), // volume 1.0
    u16(0),
    IDENTITY_MATRIX,
    u32(0),
    u32(0),
  );

  const mdhd = fullBox("mdhd", 0, 0, u32(0), u32(0), u32(sampleRate), u32(Math.max(1, totalTicks)), u16(0x55c4), u16(0));
  const hdlr = fullBox("hdlr", 0, 0, u32(0), fourcc("soun"), new Uint8Array(12), new TextEncoder().encode("SoundHandler\0"));
  const smhd = fullBox("smhd", 0, 0, new Uint8Array(4));

  const mp4a = box(
    "mp4a",
    new Uint8Array(6),
    u16(1),
    new Uint8Array(8),
    u16(channelCount),
    u16(16), // sampleSize
    u16(0),
    u16(0),
    u32(sampleRate << 16),
    buildEsds(audioDescription),
  );

  const stbl = box(
    "stbl",
    fullBox("stsd", 0, 0, u32(1), mp4a),
    buildStts(durations),
    buildStsc(samples.length),
    buildStsz(sizes),
    buildStco(chunkOffsets),
  );

  return box("trak", tkhd, box("mdia", mdhd, hdlr, box("minf", smhd, buildDinf(), stbl)));
}

/**
 * Muxes encoded H.264 video samples and optional AAC audio samples into a
 * complete fast-start MP4 byte array (`ftyp` + `moov` + `mdat`).
 */
export function muxMp4(
  config: Mp4MuxerConfig,
  videoSamples: readonly VideoSample[],
  audioSamples: readonly AudioSample[] = [],
): Uint8Array {
  const hasAudio = !!config.audio && audioSamples.length > 0;
  const videoDurationMs = videoSamples.reduce((sum, s) => sum + s.durationUs, 0) / 1000;
  const audioDurationMs = audioSamples.reduce((sum, s) => sum + s.durationUs, 0) / 1000;
  const movieDurationMs = Math.max(videoDurationMs, audioDurationMs, 1);

  const ftyp = buildFtyp();

  // Compute relative sample offsets inside mdat payload (video samples first, then audio).
  const videoRelOffsets: number[] = [];
  const audioRelOffsets: number[] = [];
  let cursor = 0;
  for (const s of videoSamples) {
    videoRelOffsets.push(cursor);
    cursor += s.data.byteLength;
  }
  for (const s of audioSamples) {
    audioRelOffsets.push(cursor);
    cursor += s.data.byteLength;
  }

  const buildMoovWithBase = (mdatPayloadBase: number) => {
    const vOffsets = videoRelOffsets.map((o) => mdatPayloadBase + o);
    const aOffsets = audioRelOffsets.map((o) => mdatPayloadBase + o);
    const tracks: Uint8Array[] = [
      buildVideoTrack(1, config.width, config.height, config.videoDescription, videoSamples, vOffsets, movieDurationMs),
    ];
    if (hasAudio && config.audio) {
      tracks.push(
        buildAudioTrack(
          2,
          config.audio.sampleRate,
          config.audio.channelCount,
          config.audio.description,
          audioSamples,
          aOffsets,
          movieDurationMs,
        ),
      );
    }
    return box("moov", buildMvhd(movieDurationMs, hasAudio ? 3 : 2), ...tracks);
  };

  // First pass measures exact `moov` size so `stco` chunk offsets point directly into `mdat`.
  const dummyMoov = buildMoovWithBase(0);
  const mdatPayloadOffset = ftyp.byteLength + dummyMoov.byteLength + 8;
  const moov = buildMoovWithBase(mdatPayloadOffset);

  const mdatBody = concat([...videoSamples.map((s) => s.data), ...audioSamples.map((s) => s.data)]);
  const mdat = concat([u32(8 + mdatBody.byteLength), fourcc("mdat"), mdatBody]);

  return concat([ftyp, moov, mdat]);
}
