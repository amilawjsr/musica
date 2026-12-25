/**
 * MUSICA Zero-Dependency Pure-JS WebM (EBML) Muxer
 * Interleaves WebCodecs EncodedVideoChunk (VP9/VP8) + EncodedAudioChunk (Opus)
 * into a standards-compliant .webm Blob at faster-than-real-time speed.
 */

function encodeVintLength(len) {
  let width = 1;
  while (width < 8 && len >= Math.pow(2, 7 * width) - 1) width++;
  const out = new Uint8Array(width);
  let v = len;
  for (let i = width - 1; i >= 0; i--) {
    out[i] = v & 0xff;
    v = Math.floor(v / 256);
  }
  out[0] |= 1 << (8 - width);
  return out;
}

function encodeUint(val) {
  if (val === 0) return new Uint8Array([0]);
  const bytes = [];
  let v = Math.floor(val);
  while (v > 0) {
    bytes.unshift(v & 0xff);
    v = Math.floor(v / 256);
  }
  return new Uint8Array(bytes);
}

function encodeFloat64(val) {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, val, false);
  return new Uint8Array(buf);
}

function encodeString(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0x7f;
  return out;
}

function concatBytes(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function ebmlElement(idBytes, payload) {
  const data = payload instanceof Uint8Array ? payload : concatBytes(payload);
  return concatBytes([new Uint8Array(idBytes), encodeVintLength(data.length), data]);
}

function buildOpusHead(channels = 2, sampleRate = 48000) {
  const buf = new ArrayBuffer(19);
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  const magic = 'OpusHead';
  for (let i = 0; i < 8; i++) u8[i] = magic.charCodeAt(i);
  u8[8] = 1; // version
  u8[9] = channels;
  dv.setUint16(10, 312, true); // pre-skip
  dv.setUint32(12, sampleRate, true);
  dv.setInt16(16, 0, true); // output gain
  u8[18] = 0; // channel mapping family
  return u8;
}

export class WebMMuxer {
  constructor({ width, height, videoCodec = 'V_VP8', audioSampleRate = 48000, audioChannels = 2, audio = true }) {
    this.width = width;
    this.height = height;
    this.videoCodec = videoCodec;
    this.audioSampleRate = audioSampleRate;
    this.audioChannels = audioChannels;
    this.hasAudio = audio;
    this.packets = [];
    this.maxTimestampMs = 0;
  }

  addVideoChunk(chunk) {
    const data = new Uint8Array(chunk.byteLength);
    chunk.copyTo(data);
    const tsMs = Math.max(0, Math.round(chunk.timestamp / 1000));
    if (tsMs > this.maxTimestampMs) this.maxTimestampMs = tsMs;
    this.packets.push({
      track: 1,
      tsMs,
      isKey: chunk.type === 'key',
      data,
    });
  }

  addAudioChunk(chunk) {
    const data = new Uint8Array(chunk.byteLength);
    chunk.copyTo(data);
    const tsMs = Math.max(0, Math.round(chunk.timestamp / 1000));
    if (tsMs > this.maxTimestampMs) this.maxTimestampMs = tsMs;
    this.packets.push({
      track: 2,
      tsMs,
      isKey: true,
      data,
    });
  }

  finalize() {
    // Sort packets chronologically (video before audio on ties)
    this.packets.sort((a, b) => a.tsMs - b.tsMs || a.track - b.track);

    const ebmlHeader = ebmlElement([0x1a, 0x45, 0xdf, 0xa3], [
      ebmlElement([0x42, 0x86], encodeUint(1)),          // EBMLVersion
      ebmlElement([0x42, 0xf7], encodeUint(1)),          // EBMLReadVersion
      ebmlElement([0x42, 0xf2], encodeUint(4)),          // EBMLMaxIDLength
      ebmlElement([0x42, 0xf3], encodeUint(8)),          // EBMLMaxSizeLength
      ebmlElement([0x42, 0x82], encodeString('webm')),   // DocType
      ebmlElement([0x42, 0x87], encodeUint(4)),          // DocTypeVersion
      ebmlElement([0x42, 0x85], encodeUint(2)),          // DocTypeReadVersion
    ]);

    const info = ebmlElement([0x15, 0x49, 0xa9, 0x66], [
      ebmlElement([0x2a, 0xd7, 0xb1], encodeUint(1_000_000)), // TimecodeScale = 1ms
      ebmlElement([0x44, 0x89], encodeFloat64(Math.max(100, this.maxTimestampMs + 33))),
      ebmlElement([0x4d, 0x80], encodeString('MUSICA')),
      ebmlElement([0x57, 0x41], encodeString('MUSICA')),
    ]);

    const videoTrack = ebmlElement([0xae], [
      ebmlElement([0xd7], encodeUint(1)),                     // TrackNumber
      ebmlElement([0x73, 0xc5], encodeUint(1)),               // TrackUID
      ebmlElement([0x83], encodeUint(1)),                     // TrackType: Video
      ebmlElement([0x86], encodeString(this.videoCodec)),     // CodecID
      ebmlElement([0xe0], [                                   // Video
        ebmlElement([0xb0], encodeUint(this.width)),          // PixelWidth
        ebmlElement([0xba], encodeUint(this.height)),         // PixelHeight
      ]),
    ]);

    const audioTrack = ebmlElement([0xae], [
      ebmlElement([0xd7], encodeUint(2)),                     // TrackNumber
      ebmlElement([0x73, 0xc5], encodeUint(2)),               // TrackUID
      ebmlElement([0x83], encodeUint(2)),                     // TrackType: Audio
      ebmlElement([0x86], encodeString('A_OPUS')),            // CodecID
      ebmlElement([0x63, 0xa2], buildOpusHead(this.audioChannels, this.audioSampleRate)),
      ebmlElement([0xe1], [                                   // Audio
        ebmlElement([0xb5], encodeFloat64(this.audioSampleRate)),
        ebmlElement([0x9f], encodeUint(this.audioChannels)),
      ]),
    ]);

    const tracks = ebmlElement([0x16, 0x54, 0xae, 0x6b], this.hasAudio ? [videoTrack, audioTrack] : [videoTrack]);

    // Build clusters (split on video keyframes or every 5 seconds)
    const clusters = [];
    let curClusterTs = 0;
    let curBlocks = [];

    const flushCluster = () => {
      if (curBlocks.length === 0) return;
      clusters.push(
        ebmlElement([0x1f, 0x43, 0xb6, 0x75], [
          ebmlElement([0xe7], encodeUint(curClusterTs)),
          ...curBlocks,
        ])
      );
      curBlocks = [];
    };

    for (const pkt of this.packets) {
      const rel = pkt.tsMs - curClusterTs;
      const shouldSplit =
        curBlocks.length > 0 &&
        ((pkt.track === 1 && pkt.isKey && rel >= 1000) || rel >= 30000 || rel < 0);

      if (shouldSplit) {
        flushCluster();
        curClusterTs = pkt.tsMs;
      } else if (curBlocks.length === 0) {
        curClusterTs = pkt.tsMs;
      }

      const relMs = Math.max(-32768, Math.min(32767, pkt.tsMs - curClusterTs));
      const header = new Uint8Array(4);
      header[0] = 0x80 | pkt.track; // VINT track number (1 or 2)
      header[1] = (relMs >> 8) & 0xff;
      header[2] = relMs & 0xff;
      header[3] = pkt.isKey ? 0x80 : 0x00;

      curBlocks.push(ebmlElement([0xa3], [header, pkt.data]));
    }
    flushCluster();

    const segment = ebmlElement([0x18, 0x53, 0x80, 0x67], [info, tracks, ...clusters]);
    return new Blob([ebmlHeader, segment], { type: 'video/webm' });
  }
}
