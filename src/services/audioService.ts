import type { Song } from '../types/music';

export interface AudioSourceAdapter {
  name: string;
  canHandle: (url: string) => boolean;
  resolveUrl: (url: string) => Promise<string>;
}

export interface AudioStateSnapshot {
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  error: string | null;
}

type AudioEventListeners = {
  stateChange?: (snapshot: AudioStateSnapshot) => void;
  ended?: () => void;
  mediaNext?: () => void;
  mediaPrev?: () => void;
};

/**
 * Centralized Singleton HTML5 Audio Service for VYBE.
 * Guarantees only ONE <audio> element exists at any time across page navigation,
 * integrates Web Audio AnalyserNode for visualization, supports Media Session API,
 * and allows plugging in custom authorized audio source adapters.
 */
class VybeAudioService {
  private audio: HTMLAudioElement;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private listeners: AudioEventListeners = {};
  private currentSong: Song | null = null;
  private adapters: AudioSourceAdapter[] = [
    {
      name: 'local-static',
      canHandle: (url) => url.startsWith('/'),
      resolveUrl: async (url) => url,
    },
    {
      name: 'authorized-https',
      canHandle: (url) => url.startsWith('https://') || url.startsWith('http://'),
      resolveUrl: async (url) => url,
    },
  ];

  private state: AudioStateSnapshot = {
    isPlaying: false,
    isBuffering: false,
    currentTime: 0,
    duration: 0,
    volume: 0.8,
    isMuted: false,
    error: null,
  };

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.audio.crossOrigin = 'anonymous';
    this.audio.volume = this.state.volume;
    this.bindAudioEvents();
  }

  public registerAdapter(adapter: AudioSourceAdapter): void {
    this.adapters.unshift(adapter);
  }

  public setListeners(listeners: AudioEventListeners): void {
    this.listeners = listeners;
  }

  public getSnapshot(): AudioStateSnapshot {
    return { ...this.state };
  }

  private emit(): void {
    this.listeners.stateChange?.({ ...this.state });
  }

  private ensureAnalyser(): void {
    if (this.analyser || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.audioContext = new AudioCtx();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.82;
      this.sourceNode = this.audioContext.createMediaElementSource(this.audio);
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.audioContext.destination);
    } catch {
      // Gracefully continue without Web Audio visualization if browser restricts cross-origin audio graph
      this.analyser = null;
    }
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.state.isPlaying) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  private bindAudioEvents(): void {
    this.audio.addEventListener('loadstart', () => {
      this.state.isBuffering = true;
      this.state.error = null;
      this.emit();
    });

    this.audio.addEventListener('waiting', () => {
      this.state.isBuffering = true;
      this.emit();
    });

    this.audio.addEventListener('canplay', () => {
      this.state.isBuffering = false;
      if (Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
        this.state.duration = this.audio.duration;
      }
      this.emit();
    });

    this.audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
        this.state.duration = this.audio.duration;
      }
      this.updateMediaPositionState();
      this.emit();
    });

    this.audio.addEventListener('playing', () => {
      this.state.isPlaying = true;
      this.state.isBuffering = false;
      this.state.error = null;
      this.updateMediaPlaybackState('playing');
      this.emit();
    });

    this.audio.addEventListener('pause', () => {
      this.state.isPlaying = false;
      this.state.isBuffering = false;
      this.updateMediaPlaybackState('paused');
      this.emit();
    });

    this.audio.addEventListener('timeupdate', () => {
      this.state.currentTime = this.audio.currentTime;
      if (Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
        this.state.duration = this.audio.duration;
      }
      this.emit();
    });

    this.audio.addEventListener('ended', () => {
      this.state.isPlaying = false;
      this.state.currentTime = this.state.duration;
      this.emit();
      this.listeners.ended?.();
    });

    this.audio.addEventListener('error', () => {
      this.state.isPlaying = false;
      this.state.isBuffering = false;
      this.state.error = 'Unable to load audio stream for this track. Please verify the audio source.';
      this.updateMediaPlaybackState('none');
      this.emit();
    });
  }

  private async resolveAudioUrl(rawUrl: string): Promise<string | null> {
    if (!rawUrl || !rawUrl.trim()) return null;
    for (const adapter of this.adapters) {
      if (adapter.canHandle(rawUrl)) {
        return adapter.resolveUrl(rawUrl);
      }
    }
    return null;
  }

  public async loadAndPlay(song: Song, autoPlay = true): Promise<void> {
    this.currentSong = song;
    this.state.error = null;
    this.state.currentTime = 0;
    this.state.duration = song.duration || 0;

    // Ensure any previous track stops cleanly before switching
    this.audio.pause();

    const resolved = await this.resolveAudioUrl(song.audioUrl);
    if (!resolved) {
      this.audio.removeAttribute('src');
      this.audio.load();
      this.state.isPlaying = false;
      this.state.isBuffering = false;
      this.state.error = 'No audio source is configured for this track yet.';
      this.updateMediaSession(song);
      this.emit();
      return;
    }

    this.state.isBuffering = autoPlay;
    this.emit();

    this.audio.src = resolved;
    this.audio.currentTime = 0;
    this.audio.load();
    this.updateMediaSession(song);

    if (autoPlay) {
      await this.play();
    }
  }

  public async play(): Promise<void> {
    if (!this.audio.src) {
      this.state.error = 'No playable audio source is loaded.';
      this.emit();
      return;
    }
    this.ensureAnalyser();
    if (this.audioContext && this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch {
        // Ignore resume errors
      }
    }
    try {
      this.state.error = null;
      await this.audio.play();
      this.state.isPlaying = true;
      this.state.isBuffering = false;
      this.updateMediaPlaybackState('playing');
      this.emit();
    } catch (err) {
      this.state.isPlaying = false;
      this.state.isBuffering = false;
      const msg = err instanceof Error ? err.message : 'Playback blocked by browser autoplay policy.';
      this.state.error = msg.includes('NotAllowedError')
        ? 'Tap play to start audio playback.'
        : 'Playback could not start. Check your audio source or connection.';
      this.emit();
    }
  }

  public pause(): void {
    this.audio.pause();
    this.state.isPlaying = false;
    this.updateMediaPlaybackState('paused');
    this.emit();
  }

  public seek(timeSec: number): void {
    if (!Number.isFinite(timeSec)) return;
    const max = Number.isFinite(this.audio.duration) && this.audio.duration > 0 ? this.audio.duration : this.state.duration;
    const clamped = Math.max(0, Math.min(timeSec, max || 0));
    if (this.audio.src) {
      this.audio.currentTime = clamped;
    }
    this.state.currentTime = clamped;
    this.updateMediaPositionState();
    this.emit();
  }

  public setVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    this.audio.volume = clamped;
    this.state.volume = clamped;
    if (clamped > 0 && this.state.isMuted) {
      this.audio.muted = false;
      this.state.isMuted = false;
    }
    this.emit();
  }

  public toggleMute(): void {
    this.audio.muted = !this.audio.muted;
    this.state.isMuted = this.audio.muted;
    this.emit();
  }

  private updateMediaPlaybackState(playbackState: MediaSessionPlaybackState): void {
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = playbackState;
      } catch {
        // Ignore unsupported browsers
      }
    }
  }

  private updateMediaPositionState(): void {
    if (
      typeof navigator !== 'undefined' &&
      'mediaSession' in navigator &&
      'setPositionState' in navigator.mediaSession &&
      Number.isFinite(this.audio.duration) &&
      this.audio.duration > 0
    ) {
      try {
        navigator.mediaSession.setPositionState({
          duration: this.audio.duration,
          playbackRate: this.audio.playbackRate || 1,
          position: Math.min(this.audio.currentTime, this.audio.duration),
        });
      } catch {
        // Ignore invalid state errors
      }
    }
  }

  private updateMediaSession(song: Song): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const artworkSrc = song.coverUrl.startsWith('/') ? `${origin}${song.coverUrl}` : song.coverUrl;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title,
        artist: song.artist,
        album: song.album,
        artwork: artworkSrc ? [{ src: artworkSrc, sizes: '512x512', type: 'image/jpeg' }] : [],
      });

      navigator.mediaSession.setActionHandler('play', () => void this.play());
      navigator.mediaSession.setActionHandler('pause', () => this.pause());
      navigator.mediaSession.setActionHandler('previoustrack', () => this.listeners.mediaPrev?.());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.listeners.mediaNext?.());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') this.seek(details.seekTime);
      });
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        this.seek(this.state.currentTime - (details.seekOffset || 10));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        this.seek(this.state.currentTime + (details.seekOffset || 10));
      });
    } catch {
      // Ignore unsupported Media Session handlers
    }
  }

  public getCurrentSong(): Song | null {
    return this.currentSong;
  }
}

export const audioService = new VybeAudioService();
