import type { TrackLyrics } from '../types/music';

/**
 * Modular Lyrics Provider Service.
 * Keeps lyrics strictly decoupled from audio metadata so an external licensed
 * lyrics provider (e.g., Musixmatch / LyricFind via VITE_LYRICS_PROVIDER_API_URL)
 * can be plugged in without changing UI components.
 *
 * Only tracks with verified synchronized timestamps are marked synchronized: true.
 */
const BUILTIN_LYRICS: Record<string, TrackLyrics> = {
  'vybe-midnight-echoes': {
    songId: 'vybe-midnight-echoes',
    available: true,
    synchronized: true,
    attribution: 'VYBE Studio Original (Synchronized Demo Script)',
    lines: [
      { time: 0, text: 'City lights dissolve along the glass' },
      { time: 5.5, text: 'Quiet chords where midnight shadows pass' },
      { time: 11.2, text: 'Every pulse slows down beneath the rain' },
      { time: 17.0, text: 'Warm analog echoes call your name' },
      { time: 23.0, text: 'Hold the stillness till the morning wakes' },
      { time: 29.0, text: 'Feel every beat the dark skyline makes' },
    ],
  },
  'vybe-velvet-horizon': {
    songId: 'vybe-velvet-horizon',
    available: true,
    synchronized: true,
    attribution: 'VYBE Studio Original (Synchronized Demo Script)',
    lines: [
      { time: 0, text: 'Dusk settles softly on the open tide' },
      { time: 5.0, text: 'Violet silver where the oceans glide' },
      { time: 10.5, text: 'Catch the rhythm in the evening air' },
      { time: 16.0, text: 'Every horizon pulls us closer there' },
      { time: 22.0, text: 'Drifting steady through the velvet blue' },
      { time: 28.0, text: 'All the quiet melodies lead back to you' },
    ],
  },
  'vybe-monsoon-raga': {
    songId: 'vybe-monsoon-raga',
    available: true,
    synchronized: true,
    attribution: 'VYBE Studio Original (Synchronized Demo Script)',
    lines: [
      { time: 0, text: 'First drops falling on the courtyard stone' },
      { time: 5.4, text: 'Strings awaken in an evening tone' },
      { time: 11.0, text: 'Amber windows glow across the street' },
      { time: 16.5, text: 'Monsoon rhythms and our heartbeats meet' },
      { time: 22.2, text: 'Through the mist a gentle raga stays' },
      { time: 27.6, text: 'Guiding twilight into golden haze' },
    ],
  },
  'vybe-neon-cipher': {
    songId: 'vybe-neon-cipher',
    available: true,
    synchronized: true,
    attribution: 'VYBE Studio Original (Synchronized Demo Script)',
    lines: [
      { time: 0, text: 'Low-lit avenues, bass beneath the floor' },
      { time: 5.8, text: 'Counting every measure through the studio door' },
      { time: 12.0, text: 'Midnight cipher running through the wire' },
      { time: 18.2, text: 'Keep the cadence climbing ever higher' },
      { time: 24.5, text: 'No static in the signal, pure tone in view' },
      { time: 30.2, text: 'Every beat stays locked and true' },
    ],
  },
  'vybe-starlit-duet': {
    songId: 'vybe-starlit-duet',
    available: true,
    synchronized: false,
    attribution: 'VYBE Studio Original (Unsynchronized Notes)',
    lines: [
      { text: 'Underneath the silver constellations' },
      { text: 'Two quiet melodies share one horizon' },
      { text: 'No hurry in the tempo, no rush in the night' },
      { text: 'Just warm strings breathing in the starlit hush' },
    ],
  },
  'vybe-baarishein-dub': {
    songId: 'vybe-baarishein-dub',
    available: true,
    synchronized: false,
    attribution: 'VYBE Studio Original (Unsynchronized Notes)',
    lines: [
      { text: 'Rain writes stories on the dark windowpane' },
      { text: 'Distant streetlights bloom in amber and violet' },
      { text: 'Stay a little longer while the melody lingers' },
      { text: 'Every quiet bar holds the warmth of home' },
    ],
  },
};

export async function fetchTrackLyrics(songId: string): Promise<TrackLyrics> {
  const externalEndpoint = import.meta.env.VITE_LYRICS_PROVIDER_API_URL;
  if (externalEndpoint) {
    try {
      const response = await fetch(`${externalEndpoint.replace(/\/$/, '')}/lyrics/${encodeURIComponent(songId)}`);
      if (response.ok) {
        const data = (await response.json()) as TrackLyrics;
        if (typeof data.available === 'boolean' && Array.isArray(data.lines)) {
          return data;
        }
      }
    } catch {
      // Fall back to local registry if external provider is unreachable
    }
  }

  const found = BUILTIN_LYRICS[songId];
  if (found) return found;

  return {
    songId,
    available: false,
    synchronized: false,
    attribution: 'Instrumental or lyrics not yet provided',
    lines: [],
  };
}
