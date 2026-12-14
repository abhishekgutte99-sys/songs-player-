/**
 * Generates CC0 original studio-synthesized demo WAV tracks and crisp PNG PWA icons
 * for VYBE so every track plays reliably via HTML5 Audio with zero broken URLs.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
fs.mkdirSync(AUDIO_DIR, { recursive: true });

// ============================================================================
// 1. PURE-NODE PNG GENERATOR (for compliant 192/512/maskable/apple-touch icons)
// ============================================================================
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function distToRoundedRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.max(Math.abs(px - cx) - (hw - r), 0);
  const dy = Math.max(Math.abs(py - cy) - (hh - r), 0);
  return Math.hypot(dx, dy) - r;
}

function generateVybeIconPng(size, { maskable = false } = {}) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const scale = maskable ? 0.72 : 0.92;

  for (let y = 0; y < size; y++) {
    const rowOffset = y * (size * 4 + 1);
    raw[rowOffset] = 0; // filter type 0
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;

      // Deep obsidian-to-indigo gradient background
      const grad = (u + v) * 0.5;
      let r = Math.round(11 + grad * 16);
      let g = Math.round(9 + grad * 11);
      let b = Math.round(20 + grad * 28);
      let a = 255;

      // Subtle radial violet glow in center
      const dCenter = Math.hypot(u - 0.5, v - 0.5);
      const glow = Math.max(0, 1 - dCenter * 2.1);
      r = Math.min(255, Math.round(r + glow * glow * 34));
      g = Math.min(255, Math.round(g + glow * glow * 16));
      b = Math.min(255, Math.round(b + glow * glow * 62));

      // Rounded icon frame for non-maskable icons
      if (!maskable) {
        const frameDist = distToRoundedRect(u, v, 0.5, 0.5, 0.5, 0.5, 0.22);
        if (frameDist > 0) {
          a = 0;
        }
      }

      // Normalize coordinates into icon glyph space [-0.5, 0.5] scaled
      const gx = (u - 0.5) / scale + 0.5;
      const gy = (v - 0.5) / scale + 0.5;

      // Draw V chevron stroke
      const strokeW = 0.046;
      const dLeft = distToSegment(gx, gy, 0.23, 0.30, 0.50, 0.74);
      const dRight = distToSegment(gx, gy, 0.50, 0.74, 0.77, 0.30);
      const dV = Math.min(dLeft, dRight);

      if (dV < strokeW && a > 0) {
        const blend = Math.min(1, Math.max(0, (strokeW - dV) * size * 0.6));
        const t = Math.min(1, Math.max(0, (gx - 0.22) / 0.56));
        // Violet #A855F7 -> Indigo #7C3AED -> Blue #3B82F6
        const sr = Math.round(168 * (1 - t) + 59 * t);
        const sg = Math.round(85 * (1 - t) + 130 * t);
        const sb = Math.round(247 * (1 - t) + 246 * t);
        r = Math.round(r * (1 - blend) + sr * blend);
        g = Math.round(g * (1 - blend) + sg * blend);
        b = Math.round(b * (1 - blend) + sb * blend);
      }

      // Three crisp center soundwave bars
      const dBarC = distToRoundedRect(gx, gy, 0.50, 0.37, 0.038, 0.115, 0.036);
      const dBarL = distToRoundedRect(gx, gy, 0.38, 0.40, 0.028, 0.065, 0.026);
      const dBarR = distToRoundedRect(gx, gy, 0.62, 0.40, 0.028, 0.065, 0.026);

      if (dBarC < 0 && a > 0) {
        r = 248; g = 250; b = 252;
      } else if (dBarL < 0 && a > 0) {
        r = 192; g = 132; b = 252;
      } else if (dBarR < 0 && a > 0) {
        r = 96; g = 165; b = 250;
      }

      const idx = rowOffset + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(path.join(PUBLIC_DIR, 'pwa-192x192.png'), generateVybeIconPng(192));
fs.writeFileSync(path.join(PUBLIC_DIR, 'pwa-512x512.png'), generateVybeIconPng(512));
fs.writeFileSync(path.join(PUBLIC_DIR, 'pwa-maskable-512x512.png'), generateVybeIconPng(512, { maskable: true }));
fs.writeFileSync(path.join(PUBLIC_DIR, 'apple-touch-icon.png'), generateVybeIconPng(180, { maskable: true }));

// ============================================================================
// 2. MUSICAL WAV SYNTHESIZER (8 DISTINCT STUDIO DEMO TRACKS)
// ============================================================================
const SAMPLE_RATE = 22050;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20);  // PCM format
  buf.writeUInt16LE(1, 22);  // Mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    // Soft saturation limiter so output is always warm and never clips
    const clamped = Math.tanh(samples[i] * 0.9);
    buf.writeInt16LE(Math.round(clamped * 32000), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function addTone(buf, startSec, durSec, freq, amp, type = 'epiano') {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const endIdx = Math.min(buf.length, Math.floor((startSec + durSec) * SAMPLE_RATE));
  const total = Math.max(1, endIdx - startIdx);

  for (let i = startIdx; i < endIdx; i++) {
    const t = (i - startIdx) / SAMPLE_RATE;
    const progress = (i - startIdx) / total;
    let env = 1;
    let sig = 0;

    if (type === 'epiano') {
      const attack = Math.min(1, t / 0.015);
      const decay = Math.exp(-t * 2.1);
      const release = progress > 0.85 ? (1 - progress) / 0.15 : 1;
      env = attack * decay * release;
      sig =
        Math.sin(2 * Math.PI * freq * t) * 0.7 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.22 * Math.exp(-t * 4.5) +
        Math.sin(2 * Math.PI * freq * 3 * t) * 0.08 * Math.exp(-t * 8);
    } else if (type === 'pad') {
      const attack = Math.min(1, t / 0.45);
      const release = progress > 0.72 ? (1 - progress) / 0.28 : 1;
      env = attack * release;
      const vibrato = 1 + 0.0025 * Math.sin(2 * Math.PI * 4.2 * t);
      sig =
        Math.sin(2 * Math.PI * freq * vibrato * t) * 0.55 +
        Math.sin(2 * Math.PI * freq * 1.003 * t) * 0.3 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.15;
    } else if (type === 'pluck') {
      const attack = Math.min(1, t / 0.006);
      const decay = Math.exp(-t * 4.8);
      env = attack * decay;
      sig =
        Math.sin(2 * Math.PI * freq * t) * 0.6 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.28 * Math.exp(-t * 6) +
        Math.sin(2 * Math.PI * freq * 3 * t) * 0.12 * Math.exp(-t * 10);
    } else if (type === 'sitar') {
      const attack = Math.min(1, t / 0.012);
      const decay = Math.exp(-t * 2.8);
      env = attack * decay;
      const bend = 1 + 0.014 * Math.exp(-t * 9);
      sig =
        Math.sin(2 * Math.PI * freq * bend * t) * 0.48 +
        Math.sin(2 * Math.PI * freq * 2 * bend * t) * 0.24 +
        Math.sin(2 * Math.PI * freq * 3 * bend * t) * 0.16 * Math.exp(-t * 4) +
        Math.sin(2 * Math.PI * freq * 4 * bend * t) * 0.12 * Math.exp(-t * 6);
    } else if (type === 'bass') {
      const attack = Math.min(1, t / 0.02);
      const decay = Math.exp(-t * 1.6);
      const release = progress > 0.8 ? (1 - progress) / 0.2 : 1;
      env = attack * decay * release;
      sig =
        Math.sin(2 * Math.PI * freq * t) * 0.82 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.18;
    } else if (type === 'kick') {
      const decay = Math.exp(-t * 15);
      const pitch = 130 * Math.exp(-t * 28) + 42;
      env = decay;
      sig = Math.sin(2 * Math.PI * pitch * t);
    } else if (type === 'snare') {
      const decay = Math.exp(-t * 24);
      const noise = Math.sin(i * 12.9898) * 43758.5453;
      const rand = (noise - Math.floor(noise)) * 2 - 1;
      env = decay;
      sig = rand * 0.65 + Math.sin(2 * Math.PI * 185 * t) * 0.35;
    } else if (type === 'hat') {
      const decay = Math.exp(-t * 52);
      const noise = Math.sin(i * 78.233) * 43758.5453;
      const rand = (noise - Math.floor(noise)) * 2 - 1;
      env = decay;
      sig = rand;
    }
    buf[i] += sig * env * amp;
  }
}

function addSimpleReverb(buf, delaySec = 0.22, wet = 0.28) {
  const delaySamples = Math.floor(delaySec * SAMPLE_RATE);
  const out = new Float32Array(buf.length);
  for (let i = 0; i < buf.length; i++) {
    const delayed = i >= delaySamples ? out[i - delaySamples] : 0;
    out[i] = buf[i] + delayed * wet;
  }
  return out;
}

function renderTrack(spec) {
  const { filename, bpm, bars, chords, melody, bassPattern, style } = spec;
  const beatSec = 60 / bpm;
  const durationSec = bars * 4 * beatSec + 1.5;
  const buf = new Float32Array(Math.floor(durationSec * SAMPLE_RATE));

  for (let bar = 0; bar < bars; bar++) {
    const chord = chords[bar % chords.length];
    const barStart = bar * 4 * beatSec;

    // Warm chord bed
    chord.forEach((note, idx) => {
      const voice = style === 'electronic' || style === 'romantic' ? 'pad' : 'epiano';
      addTone(buf, barStart + idx * 0.025, beatSec * 3.9, midiToFreq(note), 0.14, voice);
    });

    // Bassline
    bassPattern.forEach(([beatOffset, durBeats, semitoneShift]) => {
      const root = chord[0] - 12 + semitoneShift;
      addTone(buf, barStart + beatOffset * beatSec, durBeats * beatSec, midiToFreq(root), 0.26, 'bass');
    });

    // Rhythm section
    if (style === 'lofi' || style === 'hiphop') {
      addTone(buf, barStart, 0.25, 60, 0.34, 'kick');
      addTone(buf, barStart + 2.5 * beatSec, 0.25, 60, 0.26, 'kick');
      addTone(buf, barStart + 1 * beatSec, 0.18, 180, 0.14, 'snare');
      addTone(buf, barStart + 3 * beatSec, 0.18, 180, 0.16, 'snare');
      for (let h = 0; h < 8; h++) {
        addTone(buf, barStart + h * 0.5 * beatSec, 0.05, 8000, h % 2 === 0 ? 0.06 : 0.035, 'hat');
      }
    } else if (style === 'electronic' || style === 'pop') {
      for (let k = 0; k < 4; k++) {
        addTone(buf, barStart + k * beatSec, 0.22, 65, 0.34, 'kick');
        addTone(buf, barStart + (k + 0.5) * beatSec, 0.06, 8000, 0.075, 'hat');
      }
      addTone(buf, barStart + 1 * beatSec, 0.16, 200, 0.16, 'snare');
      addTone(buf, barStart + 3 * beatSec, 0.16, 200, 0.18, 'snare');
    } else if (style === 'raga') {
      // Gentle drone pulse
      addTone(buf, barStart, beatSec * 4, midiToFreq(chord[0] - 12), 0.12, 'pad');
      addTone(buf, barStart + 0 * beatSec, 0.2, 80, 0.22, 'kick');
      addTone(buf, barStart + 1.5 * beatSec, 0.14, 190, 0.1, 'pluck');
      addTone(buf, barStart + 2.5 * beatSec, 0.2, 80, 0.18, 'kick');
    }

    // Lead melody phrase
    const phrase = melody[bar % melody.length];
    const leadVoice = style === 'raga' ? 'sitar' : style === 'classical' ? 'epiano' : 'pluck';
    phrase.forEach(([beatOffset, midiNote, durBeats]) => {
      addTone(buf, barStart + beatOffset * beatSec, durBeats * beatSec, midiToFreq(midiNote), 0.22, leadVoice);
    });
  }

  // Smooth fade-in and fade-out
  const fadeSamples = Math.floor(0.8 * SAMPLE_RATE);
  for (let i = 0; i < fadeSamples && i < buf.length; i++) {
    buf[i] *= i / fadeSamples;
    buf[buf.length - 1 - i] *= i / fadeSamples;
  }

  const wet = addSimpleReverb(buf, 0.24, 0.26);
  writeWav(path.join(AUDIO_DIR, filename), wet);
}

const TRACK_SPECS = [
  {
    filename: 'midnight-echoes.wav',
    bpm: 84,
    bars: 12,
    style: 'lofi',
    chords: [
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [60, 64, 67, 71], // Cmaj7
      [55, 59, 62, 67], // G6
    ],
    bassPattern: [[0, 1.8, 0], [2, 1.8, 0]],
    melody: [
      [[0, 76, 1], [1.5, 72, 1], [2.5, 74, 1.2]],
      [[0, 72, 1], [1, 69, 1], [2.5, 76, 1.4]],
      [[0, 79, 1.2], [1.5, 76, 1], [3, 74, 0.8]],
      [[0, 74, 1.5], [2, 71, 1.5]],
    ],
  },
  {
    filename: 'velvet-horizon.wav',
    bpm: 102,
    bars: 14,
    style: 'pop',
    chords: [
      [62, 65, 69, 72], // Dm7
      [58, 62, 65, 69], // Bbmaj7
      [53, 57, 60, 65], // F
      [60, 64, 67, 72], // C
    ],
    bassPattern: [[0, 1, 0], [1.5, 1, 0], [3, 0.8, 7]],
    melody: [
      [[0, 77, 0.75], [0.75, 74, 0.75], [1.5, 72, 1], [3, 74, 0.8]],
      [[0, 74, 1], [1.5, 77, 0.75], [2.5, 81, 1.2]],
      [[0, 81, 0.75], [1, 79, 0.75], [2, 77, 1.5]],
      [[0, 76, 1], [1.5, 72, 1], [2.5, 74, 1.2]],
    ],
  },
  {
    filename: 'monsoon-raga.wav',
    bpm: 90,
    bars: 12,
    style: 'raga',
    chords: [
      [55, 62, 67, 71], // G drone + maj7
      [55, 60, 66, 69], // Lydian color
      [55, 62, 67, 74], // Open fifth
      [55, 61, 67, 71], // Kalyan tint
    ],
    bassPattern: [[0, 3.8, 0]],
    melody: [
      [[0, 79, 1], [1, 78, 0.75], [1.75, 74, 1], [3, 71, 0.9]],
      [[0, 74, 0.75], [0.75, 76, 0.75], [1.5, 79, 1.2], [3, 83, 0.9]],
      [[0, 81, 1], [1, 79, 0.75], [2, 74, 1], [3.25, 76, 0.7]],
      [[0, 78, 1], [1.25, 79, 1.25], [2.75, 74, 1.1]],
    ],
  },
  {
    filename: 'kinetic-pulse.wav',
    bpm: 122,
    bars: 16,
    style: 'electronic',
    chords: [
      [57, 60, 64, 69], // Am
      [53, 57, 60, 65], // F
      [55, 59, 62, 67], // G
      [52, 55, 59, 64], // Em
    ],
    bassPattern: [[0, 0.45, 0], [0.5, 0.45, 12], [1, 0.45, 0], [1.5, 0.45, 12], [2, 0.45, 0], [2.5, 0.45, 12], [3, 0.45, 0], [3.5, 0.45, 7]],
    melody: [
      [[0, 76, 0.5], [0.5, 79, 0.5], [1, 81, 0.75], [2, 79, 0.5], [3, 76, 0.75]],
      [[0, 77, 0.5], [1, 81, 0.75], [2, 84, 0.75], [3, 81, 0.75]],
      [[0, 79, 0.5], [0.5, 83, 0.5], [1.5, 86, 1], [3, 83, 0.75]],
      [[0, 79, 0.75], [1, 76, 0.75], [2, 74, 1.5]],
    ],
  },
  {
    filename: 'amber-solitude.wav',
    bpm: 76,
    bars: 10,
    style: 'classical',
    chords: [
      [60, 64, 67, 71], // Cmaj7
      [57, 60, 64, 69], // Am9
      [53, 57, 60, 64], // Fmaj7
      [55, 59, 62, 65], // G7
    ],
    bassPattern: [[0, 3.6, 0]],
    melody: [
      [[0, 76, 1.2], [1.5, 79, 1], [2.5, 83, 1.3]],
      [[0, 81, 1.4], [2, 76, 1.5]],
      [[0, 77, 1], [1, 76, 1], [2, 72, 1.6]],
      [[0, 74, 1.5], [2, 71, 1.5]],
    ],
  },
  {
    filename: 'neon-cipher.wav',
    bpm: 96,
    bars: 14,
    style: 'hiphop',
    chords: [
      [54, 57, 61, 64], // F#m7
      [50, 54, 57, 61], // Dmaj7
      [52, 56, 59, 64], // E6
      [49, 52, 56, 59], // C#m7
    ],
    bassPattern: [[0, 1.4, 0], [1.75, 0.6, 0], [2.5, 1.2, 7]],
    melody: [
      [[0, 73, 0.5], [0.75, 76, 0.75], [2, 78, 0.75], [3, 76, 0.5]],
      [[0, 78, 0.75], [1, 73, 0.5], [2, 71, 1]],
      [[0, 76, 0.5], [1, 74, 0.75], [2.25, 71, 1]],
      [[0, 73, 1], [1.5, 68, 1], [3, 71, 0.8]],
    ],
  },
  {
    filename: 'starlit-duet.wav',
    bpm: 88,
    bars: 12,
    style: 'romantic',
    chords: [
      [63, 67, 70, 74], // Ebmaj7
      [60, 63, 67, 70], // Cm7
      [56, 60, 63, 67], // Abmaj7
      [58, 62, 65, 70], // Bb6
    ],
    bassPattern: [[0, 2, 0], [2, 1.8, 7]],
    melody: [
      [[0, 79, 1.2], [1.5, 82, 1], [2.75, 86, 1.1]],
      [[0, 84, 1], [1.25, 82, 1], [2.5, 79, 1.2]],
      [[0, 80, 1.2], [1.5, 79, 1], [2.5, 75, 1.2]],
      [[0, 77, 1.6], [2, 74, 1.6]],
    ],
  },
  {
    filename: 'solaris-run.wav',
    bpm: 128,
    bars: 16,
    style: 'electronic',
    chords: [
      [60, 64, 67, 72], // C
      [55, 59, 62, 67], // G
      [57, 60, 64, 69], // Am
      [53, 57, 60, 65], // F
    ],
    bassPattern: [[0, 0.5, 0], [0.5, 0.5, 0], [1.5, 0.5, 7], [2, 0.5, 0], [3, 0.75, 12]],
    melody: [
      [[0, 84, 0.5], [0.5, 83, 0.5], [1, 79, 0.75], [2, 84, 0.75], [3, 86, 0.75]],
      [[0, 86, 0.5], [1, 83, 0.75], [2, 79, 0.75], [3, 83, 0.75]],
      [[0, 81, 0.5], [0.5, 84, 0.5], [1.5, 88, 1], [3, 84, 0.75]],
      [[0, 84, 0.75], [1, 81, 0.75], [2, 79, 1.25]],
    ],
  },
];

for (const spec of TRACK_SPECS) {
  renderTrack(spec);
}

console.log(`Generated 4 PWA PNG icons and ${TRACK_SPECS.length} studio demo WAV tracks.`);
