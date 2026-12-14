import React from 'react';
import {
  AlertCircle,
  Heart,
  ListMusic,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLibrary } from '../../context/LibraryContext';
import { usePlayer } from '../../context/PlayerContext';
import { formatTime } from '../../utils/formatTime';
import { ArtworkImage } from '../common/ArtworkImage';

export const BottomPlayer: React.FC = () => {
  const navigate = useNavigate();
  const {
    currentSong,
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
    togglePlayPause,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();

  const { isLiked, toggleLikeSong } = useLibrary();

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volumePercent = isMuted ? 0 : Math.round(volume * 100);
  const liked = currentSong ? isLiked(currentSong.id) : false;

  return (
    <footer
      aria-label="Music Player"
      className="hidden md:grid grid-cols-[minmax(220px,1fr)_minmax(340px,1.5fr)_minmax(220px,1fr)] items-center gap-4 h-[84px] px-5 bg-[#0E0C15]/95 backdrop-blur-xl border-t border-white/8 shrink-0 z-40"
    >
      {/* Left: Track Info & Like */}
      <div className="flex items-center gap-3.5 min-w-0">
        {currentSong ? (
          <>
            <button
              type="button"
              onClick={() => navigate('/now-playing')}
              className="relative group w-13 h-13 rounded-lg overflow-hidden shrink-0 focus-visible:outline-2 focus-visible:outline-violet-400"
              aria-label="Open full-screen Now Playing"
            >
              <ArtworkImage
                src={currentSong.coverUrl}
                alt={currentSong.title}
                accentColor={currentSong.accentColor}
                className="w-13 h-13"
              />
              <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <Maximize2 className="w-4 h-4 text-white" />
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => navigate('/now-playing')}
                className="block text-sm font-semibold text-white hover:text-violet-300 transition-colors truncate max-w-full text-left"
              >
                {currentSong.title}
              </button>
              <p className="text-xs text-[#9893AC] truncate">
                {currentSong.artist} · {currentSong.album}
              </p>
              {error && (
                <p className="flex items-center gap-1 text-[11px] text-amber-400 truncate mt-0.5" role="alert">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span className="truncate">{error}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void toggleLikeSong(currentSong.id)}
              aria-label={liked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
              aria-pressed={liked}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                liked ? 'text-violet-400 hover:bg-violet-500/10' : 'text-[#9893AC] hover:text-white hover:bg-white/6'
              }`}
            >
              <Heart className={`w-4 h-4 ${liked ? 'fill-violet-400' : ''}`} />
            </button>
          </>
        ) : (
          <p className="text-xs text-[#9893AC]">Select a track to begin playback</p>
        )}
      </div>

      {/* Center: Playback Controls & Progress Bar */}
      <div className="flex flex-col items-center gap-1.5 w-full max-w-xl mx-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label="Toggle shuffle"
            aria-pressed={shuffle}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
              shuffle ? 'text-violet-400 bg-violet-500/12' : 'text-[#9893AC] hover:text-white hover:bg-white/6'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={prevTrack}
            aria-label="Previous track"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-200 hover:text-white hover:bg-white/6 transition-colors"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-10 h-10 rounded-full bg-white text-[#09080D] hover:scale-105 active:scale-95 flex items-center justify-center transition-transform shadow-md"
          >
            {isBuffering ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={nextTrack}
            aria-label="Next track"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-200 hover:text-white hover:bg-white/6 transition-colors"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={cycleRepeat}
            aria-label={`Repeat mode: ${repeatMode}`}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
              repeatMode !== 'off'
                ? 'text-violet-400 bg-violet-500/12'
                : 'text-[#9893AC] hover:text-white hover:bg-white/6'
            }`}
          >
            {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex items-center gap-2.5 w-full">
          <span className="text-[11px] font-mono-tabular text-[#9893AC] w-10 text-right">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(duration, 1)}
            step={0.1}
            value={Math.min(currentTime, Math.max(duration, 1))}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek track position"
            className="vybe-slider flex-1 h-4"
            style={{
              background: `linear-gradient(to right, #8B5CF6 ${progressPercent}%, rgba(255,255,255,0.16) ${progressPercent}%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />
          <span className="text-[11px] font-mono-tabular text-[#9893AC] w-10">
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Right: Volume, Queue, Fullscreen */}
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setQueueOpen(!isQueueOpen)}
          aria-label="Toggle queue"
          aria-pressed={isQueueOpen}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            isQueueOpen ? 'text-violet-400 bg-violet-500/15' : 'text-[#9893AC] hover:text-white hover:bg-white/6'
          }`}
        >
          <ListMusic className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 w-32">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/6 shrink-0"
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
            aria-label="Adjust volume"
            className="vybe-slider w-full"
            style={{
              background: `linear-gradient(to right, #A78BFA ${volumePercent}%, rgba(255,255,255,0.16) ${volumePercent}%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />
        </div>

        <button
          type="button"
          onClick={() => navigate('/now-playing')}
          aria-label="Full-screen player"
          className="w-10 h-10 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/6 transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </footer>
  );
};
