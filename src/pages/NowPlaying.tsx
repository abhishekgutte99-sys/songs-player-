import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Heart,
  ListMusic,
  Loader2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ArtworkImage } from '../components/common/ArtworkImage';
import { AudioVisualizer } from '../components/player/AudioVisualizer';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { fetchTrackLyrics } from '../services/lyricsService';
import type { TrackLyrics } from '../types/music';
import { formatTime } from '../utils/formatTime';

const NowPlaying: React.FC = () => {
  const navigate = useNavigate();
  const {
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
    togglePlayPause,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    playPlaylist,
    removeFromQueue,
    reorderQueue,
  } = usePlayer();

  const { isLiked, toggleLikeSong } = useLibrary();

  const [panelTab, setPanelTab] = useState<'lyrics' | 'queue'>('lyrics');
  const [lyrics, setLyrics] = useState<TrackLyrics | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [userScrolling, setUserScrolling] = useState(false);
  const activeLineRef = useRef<HTMLParagraphElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!currentSong) return;
    let cancelled = false;
    setLyricsLoading(true);
    void fetchTrackLyrics(currentSong.id)
      .then((res) => {
        if (!cancelled) setLyrics(res);
      })
      .finally(() => {
        if (!cancelled) setLyricsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentSong?.id]);

  const activeLyricIndex = useMemo(() => {
    if (!lyrics || !lyrics.available || !lyrics.synchronized) return -1;
    let active = -1;
    for (let i = 0; i < lyrics.lines.length; i++) {
      const t = lyrics.lines[i].time;
      if (typeof t === 'number' && currentTime >= t) {
        active = i;
      }
    }
    return active;
  }, [lyrics, currentTime]);

  useEffect(() => {
    if (panelTab !== 'lyrics' || userScrolling || activeLyricIndex < 0) return;
    activeLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeLyricIndex, panelTab, userScrolling]);

  if (!currentSong) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-lg font-display font-semibold text-white">Nothing is currently playing</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium"
        >
          Browse Music
        </button>
      </div>
    );
  }

  const accent = currentSong.accentColor || '#7C3AED';
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volumePercent = isMuted ? 0 : Math.round(volume * 100);
  const liked = isLiked(currentSong.id);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col">
      {/* Dynamic Artwork-Derived Ambient Background */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(circle at 24% 25%, ${accent}48 0%, rgba(16, 12, 28, 0.92) 55%, #09080D 100%)`,
        }}
        aria-hidden="true"
      />

      {/* Top Navigation Bar */}
      <header className="relative z-10 flex items-center justify-between px-5 md:px-8 h-16 shrink-0">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#D6D2E4] hover:text-white hover:bg-white/10 transition-colors"
        >
          <ChevronDown className="w-5 h-5" />
          Back
        </button>

        <div className="text-center hidden sm:block">
          <p className="text-xs text-[#B7B2C8]">Playing from {currentSong.album}</p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white/8 border border-white/10">
          <button
            type="button"
            onClick={() => setPanelTab('lyrics')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              panelTab === 'lyrics' ? 'bg-violet-600 text-white' : 'text-[#D6D2E4] hover:text-white'
            }`}
          >
            <Mic2 className="w-3.5 h-3.5" />
            Lyrics
          </button>
          <button
            type="button"
            onClick={() => setPanelTab('queue')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              panelTab === 'queue' ? 'bg-violet-600 text-white' : 'text-[#D6D2E4] hover:text-white'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            Queue ({queue.length})
          </button>
        </div>
      </header>

      {/* Main Immersive 2-Column Content */}
      <div className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 md:px-8 py-4 md:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Artwork, Metadata, Visualizer & Controls */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start space-y-6">
          <div className="w-full max-w-[360px] aspect-square rounded-3xl overflow-hidden shadow-2xl shadow-black/60 border border-white/12">
            <ArtworkImage
              src={currentSong.coverUrl}
              alt={currentSong.title}
              accentColor={accent}
              rounded="2xl"
              className="w-full h-full"
            />
          </div>

          <div className="w-full max-w-[380px] space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white truncate">
                  {currentSong.title}
                </h1>
                <p className="text-sm text-[#C7C2DA] mt-1 truncate">
                  {currentSong.artist} · {currentSong.album}
                </p>
                <p className="text-xs text-[#9893AC] mt-1">
                  {currentSong.genre} · {currentSong.license}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void toggleLikeSong(currentSong.id)}
                aria-label={liked ? 'Unlike song' : 'Like song'}
                aria-pressed={liked}
                className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors shrink-0 ${
                  liked ? 'text-violet-400 bg-violet-500/15' : 'text-[#B7B2C8] hover:text-white hover:bg-white/10'
                }`}
              >
                <Heart className={`w-5 h-5 ${liked ? 'fill-violet-400' : ''}`} />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Subtle Real-Time Audio Visualizer */}
            <AudioVisualizer isPlaying={isPlaying} accentColor={accent} className="w-full h-11 opacity-85" />

            {/* Scrubber */}
            <div className="space-y-1.5">
              <input
                type="range"
                min={0}
                max={Math.max(duration, 1)}
                step={0.1}
                value={Math.min(currentTime, Math.max(duration, 1))}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Seek position"
                className="vybe-slider w-full"
                style={{
                  background: `linear-gradient(to right, ${accent} ${progressPercent}%, rgba(255,255,255,0.2) ${progressPercent}%)`,
                  height: '5px',
                  borderRadius: '9999px',
                }}
              />
              <div className="flex justify-between text-xs font-mono-tabular text-[#B7B2C8]">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Playback Controls */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label="Shuffle"
                aria-pressed={shuffle}
                className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors ${
                  shuffle ? 'text-violet-300 bg-violet-500/20' : 'text-[#B7B2C8] hover:text-white'
                }`}
              >
                <Shuffle className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={prevTrack}
                aria-label="Previous track"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors"
              >
                <SkipBack className="w-6 h-6 fill-current" />
              </button>

              <button
                type="button"
                onClick={togglePlayPause}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-15 h-15 rounded-full bg-white text-[#09080D] hover:scale-105 active:scale-95 flex items-center justify-center shadow-xl transition-transform"
              >
                {isBuffering ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-7 h-7 fill-current" />
                ) : (
                  <Play className="w-7 h-7 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={nextTrack}
                aria-label="Next track"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors"
              >
                <SkipForward className="w-6 h-6 fill-current" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                aria-label={`Repeat: ${repeatMode}`}
                className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors ${
                  repeatMode !== 'off' ? 'text-violet-300 bg-violet-500/20' : 'text-[#B7B2C8] hover:text-white'
                }`}
              >
                {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
              </button>
            </div>

            {/* Volume Control */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#B7B2C8] hover:text-white hover:bg-white/8"
              >
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="vybe-slider flex-1"
                style={{
                  background: `linear-gradient(to right, #C4B5FD ${volumePercent}%, rgba(255,255,255,0.18) ${volumePercent}%)`,
                  height: '4px',
                  borderRadius: '9999px',
                }}
              />
              <span className="text-xs font-mono-tabular text-[#B7B2C8] w-9 text-right">
                {volumePercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Right: Synchronized Lyrics / Queue Panel */}
        <div className="lg:col-span-6 h-[420px] lg:h-[540px] rounded-3xl bg-black/30 backdrop-blur-xl border border-white/10 flex flex-col overflow-hidden">
          {panelTab === 'lyrics' ? (
            <>
              <div className="px-6 py-4 border-b border-white/8 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-sm font-semibold text-white">Lyrics</h2>
                  <p className="text-xs text-[#9893AC] mt-0.5">
                    {lyrics?.available
                      ? lyrics.synchronized
                        ? 'Synchronized · Click any line to jump'
                        : 'Unsynchronized lyric notes'
                      : 'Unavailable for this recording'}
                  </p>
                </div>
                {lyrics?.attribution && (
                  <span className="text-[11px] text-[#9893AC] truncate max-w-[200px]">
                    {lyrics.attribution}
                  </span>
                )}
              </div>

              <div
                onWheel={() => {
                  setUserScrolling(true);
                  if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
                  scrollTimerRef.current = window.setTimeout(() => setUserScrolling(false), 4000);
                }}
                onTouchMove={() => {
                  setUserScrolling(true);
                  if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
                  scrollTimerRef.current = window.setTimeout(() => setUserScrolling(false), 4000);
                }}
                className="flex-1 overflow-y-auto px-6 py-8 space-y-5"
              >
                {lyricsLoading ? (
                  <div className="h-full flex items-center justify-center text-sm text-[#9893AC]">
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Loading lyrics...
                  </div>
                ) : !lyrics || !lyrics.available || lyrics.lines.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center max-w-xs mx-auto space-y-2.5">
                    <Mic2 className="w-8 h-8 text-[#6F6A85]" />
                    <p className="font-display text-base font-semibold text-white">Lyrics not available</p>
                    <p className="text-xs text-[#9893AC] leading-relaxed">
                      This track is an instrumental recording or does not have licensed lyrics configured yet.
                    </p>
                  </div>
                ) : (
                  lyrics.lines.map((line, idx) => {
                    const isActive = lyrics.synchronized && idx === activeLyricIndex;
                    const isPast = lyrics.synchronized && activeLyricIndex > idx;
                    return (
                      <p
                        key={idx}
                        ref={isActive ? activeLineRef : null}
                        onClick={() => {
                          if (lyrics.synchronized && typeof line.time === 'number') {
                            seek(line.time);
                          }
                        }}
                        className={`font-display text-xl sm:text-2xl leading-snug transition-all duration-300 ${
                          lyrics.synchronized ? 'cursor-pointer' : ''
                        } ${
                          isActive
                            ? 'text-white font-bold scale-[1.02] origin-left'
                            : isPast
                              ? 'text-white/45 font-medium'
                              : lyrics.synchronized
                                ? 'text-white/60 hover:text-white/90 font-medium'
                                : 'text-white/85 font-medium'
                        }`}
                      >
                        {line.text}
                      </p>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <>
              <div className="px-6 py-4 border-b border-white/8 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-white">Up Next</h2>
                <span className="text-xs font-mono-tabular text-[#9893AC]">{queue.length} tracks</span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {queue.map((item, idx) => {
                  const active = idx === queueIndex;
                  return (
                    <div
                      key={`${item.id}-${idx}`}
                      className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${
                        active ? 'bg-violet-600/20 border border-violet-500/30' : 'hover:bg-white/6'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => playPlaylist(queue, idx)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <ArtworkImage
                          src={item.coverUrl}
                          alt={item.title}
                          accentColor={item.accentColor}
                          className="w-10 h-10 shrink-0"
                          rounded="md"
                        />
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm truncate ${active ? 'text-violet-200 font-semibold' : 'text-white'}`}>
                            {item.title}
                          </p>
                          <p className="text-xs text-[#9893AC] truncate">{item.artist}</p>
                        </div>
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderQueue(idx, idx - 1)}
                          aria-label={`Move ${item.title} up`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white disabled:opacity-25"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === queue.length - 1}
                          onClick={() => reorderQueue(idx, idx + 1)}
                          aria-label={`Move ${item.title} down`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white disabled:opacity-25"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromQueue(idx)}
                          aria-label={`Remove ${item.title}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default NowPlaying;
