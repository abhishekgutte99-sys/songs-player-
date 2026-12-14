import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { audioService } from '../services/audioService';
import type { RepeatMode, Song } from '../types/music';
import { useAuth } from './AuthContext';
import { useLibrary } from './LibraryContext';

const LAST_PLAYER_STATE_KEY = 'vybe_last_player_state_v1';

interface PlayerContextValue {
  currentSong: Song | null;
  queue: Song[];
  queueIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  error: string | null;
  isQueueOpen: boolean;
  setQueueOpen: (open: boolean) => void;
  playSong: (song: Song, contextQueue?: Song[]) => void;
  playPlaylist: (tracks: Song[], startIndex?: number) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (timeSec: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (song: Song) => void;
  playNext: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { songs, recordPlay, showToast } = useLibrary();
  const { preferences, updatePreferences } = useAuth();

  const [queue, setQueue] = useState<Song[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(-1);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState<number>(preferences.volume ?? 0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [error, setError] = useState<string | null>(null);
  const [isQueueOpen, setQueueOpen] = useState(false);

  const hydratedRef = useRef(false);
  const queueRef = useRef(queue);
  const queueIndexRef = useRef(queueIndex);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeatMode);
  const currentTimeRef = useRef(currentTime);
  const currentSongRef = useRef(currentSong);
  const volumeRef = useRef(volume);
  const autoplayRef = useRef(preferences.autoplay);

  queueRef.current = queue;
  queueIndexRef.current = queueIndex;
  shuffleRef.current = shuffle;
  repeatRef.current = repeatMode;
  currentTimeRef.current = currentTime;
  currentSongRef.current = currentSong;
  volumeRef.current = volume;
  autoplayRef.current = preferences.autoplay;

  // Hydrate remembered track & preferences once catalog loads
  useEffect(() => {
    if (hydratedRef.current || songs.length === 0) return;
    hydratedRef.current = true;
    try {
      const saved = localStorage.getItem(LAST_PLAYER_STATE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          songId?: string;
          shuffle?: boolean;
          repeatMode?: RepeatMode;
        };
        if (typeof parsed.shuffle === 'boolean') setShuffle(parsed.shuffle);
        if (parsed.repeatMode) setRepeatMode(parsed.repeatMode);
        const match = songs.find((s) => s.id === parsed.songId) || songs[0];
        if (match) {
          setQueue(songs);
          const idx = songs.findIndex((s) => s.id === match.id);
          setQueueIndex(idx);
          setCurrentSong(match);
          setDuration(match.duration);
          void audioService.loadAndPlay(match, false);
          return;
        }
      }
    } catch {
      // Fallback to first track
    }
    setQueue(songs);
    setQueueIndex(0);
    setCurrentSong(songs[0]);
    setDuration(songs[0].duration);
    void audioService.loadAndPlay(songs[0], false);
  }, [songs]);

  // Sync saved volume preference to audio engine
  useEffect(() => {
    audioService.setVolume(preferences.volume);
    setVolumeState(preferences.volume);
  }, [preferences.volume]);

  // Persist current track & modes
  useEffect(() => {
    if (!currentSong) return;
    try {
      localStorage.setItem(
        LAST_PLAYER_STATE_KEY,
        JSON.stringify({ songId: currentSong.id, shuffle, repeatMode }),
      );
    } catch {
      // Ignore
    }
  }, [currentSong, shuffle, repeatMode]);

  const startTrackAtIndex = useCallback(
    (targetQueue: Song[], index: number, autoPlay = true) => {
      const track = targetQueue[index];
      if (!track) return;
      setQueue(targetQueue);
      setQueueIndex(index);
      setCurrentSong(track);
      setDuration(track.duration);
      setCurrentTime(0);
      setError(null);
      void audioService.loadAndPlay(track, autoPlay);
      if (autoPlay) {
        recordPlay(track);
      }
    },
    [recordPlay],
  );

  const playSong = useCallback(
    (song: Song, contextQueue?: Song[]) => {
      const baseQueue = contextQueue && contextQueue.length > 0 ? contextQueue : queueRef.current.length > 0 ? queueRef.current : songs;
      const existingIdx = baseQueue.findIndex((s) => s.id === song.id);
      if (existingIdx >= 0) {
        startTrackAtIndex(baseQueue, existingIdx, true);
      } else {
        const nextQueue = [song, ...baseQueue];
        startTrackAtIndex(nextQueue, 0, true);
      }
    },
    [songs, startTrackAtIndex],
  );

  const playPlaylist = useCallback(
    (tracks: Song[], startIndex = 0) => {
      if (tracks.length === 0) return;
      const safeIndex = Math.max(0, Math.min(startIndex, tracks.length - 1));
      startTrackAtIndex(tracks, safeIndex, true);
    },
    [startTrackAtIndex],
  );

  const nextTrack = useCallback(() => {
    const q = queueRef.current;
    if (q.length === 0) return;

    if (shuffleRef.current && q.length > 1) {
      let randIdx = queueIndexRef.current;
      while (randIdx === queueIndexRef.current) {
        randIdx = Math.floor(Math.random() * q.length);
      }
      startTrackAtIndex(q, randIdx, true);
      return;
    }

    const nextIdx = queueIndexRef.current + 1;
    if (nextIdx < q.length) {
      startTrackAtIndex(q, nextIdx, true);
    } else if (repeatRef.current === 'all') {
      startTrackAtIndex(q, 0, true);
    } else {
      audioService.pause();
    }
  }, [startTrackAtIndex]);

  const prevTrack = useCallback(() => {
    const q = queueRef.current;
    if (q.length === 0) return;
    if (currentTimeRef.current > 3) {
      audioService.seek(0);
      return;
    }
    const prevIdx = queueIndexRef.current - 1;
    if (prevIdx >= 0) {
      startTrackAtIndex(q, prevIdx, true);
    } else if (repeatRef.current === 'all') {
      startTrackAtIndex(q, q.length - 1, true);
    } else {
      audioService.seek(0);
    }
  }, [startTrackAtIndex]);

  const togglePlayPause = useCallback(() => {
    if (!currentSongRef.current) {
      if (songs[0]) playSong(songs[0], songs);
      return;
    }
    if (audioService.getSnapshot().isPlaying) {
      audioService.pause();
    } else {
      void audioService.play();
    }
  }, [songs, playSong]);

  const seek = useCallback((timeSec: number) => {
    audioService.seek(timeSec);
  }, []);

  const setVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      audioService.setVolume(clamped);
      setVolumeState(clamped);
      updatePreferences({ volume: clamped });
    },
    [updatePreferences],
  );

  const toggleMute = useCallback(() => {
    audioService.toggleMute();
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => {
      showToast(!prev ? 'Shuffle on' : 'Shuffle off');
      return !prev;
    });
  }, [showToast]);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => {
      const next: RepeatMode = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      showToast(next === 'off' ? 'Repeat off' : next === 'all' ? 'Repeat all' : 'Repeat one');
      return next;
    });
  }, [showToast]);

  const addToQueue = useCallback(
    (song: Song) => {
      setQueue((prev) => [...prev, song]);
      showToast(`Added "${song.title}" to queue`);
    },
    [showToast],
  );

  const playNext = useCallback(
    (song: Song) => {
      setQueue((prev) => {
        if (prev.length === 0) return [song];
        const insertAt = Math.max(0, queueIndexRef.current + 1);
        const next = [...prev];
        next.splice(insertAt, 0, song);
        return next;
      });
      showToast(`"${song.title}" will play next`);
    },
    [showToast],
  );

  const removeFromQueue = useCallback((index: number) => {
    setQueue((prev) => {
      if (index < 0 || index >= prev.length) return prev;
      const next = prev.filter((_, i) => i !== index);
      if (index < queueIndexRef.current) {
        setQueueIndex((idx) => Math.max(0, idx - 1));
      } else if (index === queueIndexRef.current && next.length > 0) {
        const clamped = Math.min(index, next.length - 1);
        setQueueIndex(clamped);
        setCurrentSong(next[clamped]);
        void audioService.loadAndPlay(next[clamped], false);
      }
      return next;
    });
  }, []);

  const reorderQueue = useCallback((fromIndex: number, toIndex: number) => {
    setQueue((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);

      // Keep queueIndex synced to the active track
      const currIdx = queueIndexRef.current;
      if (currIdx === fromIndex) {
        setQueueIndex(toIndex);
      } else if (fromIndex < currIdx && toIndex >= currIdx) {
        setQueueIndex(currIdx - 1);
      } else if (fromIndex > currIdx && toIndex <= currIdx) {
        setQueueIndex(currIdx + 1);
      }
      return next;
    });
  }, []);

  const clearQueue = useCallback(() => {
    const active = currentSongRef.current;
    if (active) {
      setQueue([active]);
      setQueueIndex(0);
    } else {
      setQueue([]);
      setQueueIndex(-1);
    }
    showToast('Cleared upcoming queue');
  }, [showToast]);

  // Connect audioService callbacks
  useEffect(() => {
    audioService.setListeners({
      stateChange: (snap) => {
        setIsPlaying(snap.isPlaying);
        setIsBuffering(snap.isBuffering);
        setCurrentTime(snap.currentTime);
        if (snap.duration > 0) setDuration(snap.duration);
        setVolumeState(snap.volume);
        setIsMuted(snap.isMuted);
        setError(snap.error);
      },
      ended: () => {
        if (repeatRef.current === 'one' && currentSongRef.current) {
          audioService.seek(0);
          void audioService.play();
          return;
        }
        if (autoplayRef.current || repeatRef.current === 'all') {
          nextTrack();
        }
      },
      mediaNext: nextTrack,
      mediaPrev: prevTrack,
    });
  }, [nextTrack, prevTrack]);

  // Global Keyboard Shortcuts (guarded against input fields)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        audioService.seek(currentTimeRef.current + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        audioService.seek(currentTimeRef.current - 5);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        setVolume(Math.min(1, +(volumeRef.current + 0.05).toFixed(2)));
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        setVolume(Math.max(0, +(volumeRef.current - 0.05).toFixed(2)));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlayPause, setVolume]);

  return (
    <PlayerContext.Provider
      value={{
        currentSong,
        queue,
        queueIndex,
        isPlaying,
        isBuffering,
        currentTime,
        duration,
        volume,
        isMuted,
        shuffle,
        repeatMode,
        error,
        isQueueOpen,
        setQueueOpen,
        playSong,
        playPlaylist,
        togglePlayPause,
        nextTrack,
        prevTrack,
        seek,
        setVolume,
        toggleMute,
        toggleShuffle,
        cycleRepeat,
        addToQueue,
        playNext,
        removeFromQueue,
        reorderQueue,
        clearQueue,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
