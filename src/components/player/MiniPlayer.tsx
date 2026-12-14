import React from 'react';
import { Heart, Loader2, Pause, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLibrary } from '../../context/LibraryContext';
import { usePlayer } from '../../context/PlayerContext';
import { ArtworkImage } from '../common/ArtworkImage';

export const MiniPlayer: React.FC = () => {
  const navigate = useNavigate();
  const { currentSong, isPlaying, isBuffering, currentTime, duration, togglePlayPause } = usePlayer();
  const { isLiked, toggleLikeSong } = useLibrary();

  if (!currentSong) return null;

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const liked = isLiked(currentSong.id);

  return (
    <div className="md:hidden fixed left-2.5 right-2.5 bottom-[62px] z-40 rounded-xl bg-[#171326]/95 backdrop-blur-xl border border-white/10 overflow-hidden shadow-2xl">
      <div className="h-[2px] w-full bg-white/10">
        <div
          className="h-full bg-gradient-to-r from-violet-500 to-blue-400 transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex items-center gap-2.5 px-2.5 h-13">
        <button
          type="button"
          onClick={() => navigate('/now-playing')}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left py-1"
          aria-label={`Open Now Playing for ${currentSong.title}`}
        >
          <ArtworkImage
            src={currentSong.coverUrl}
            alt={currentSong.title}
            accentColor={currentSong.accentColor}
            className="w-9 h-9 shrink-0"
            rounded="md"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{currentSong.title}</p>
            <p className="text-[11px] text-[#9893AC] truncate">{currentSong.artist}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => void toggleLikeSong(currentSong.id)}
          aria-label={liked ? 'Unlike track' : 'Like track'}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#9893AC] active:scale-95"
        >
          <Heart className={`w-4 h-4 ${liked ? 'text-violet-400 fill-violet-400' : ''}`} />
        </button>

        <button
          type="button"
          onClick={togglePlayPause}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white active:scale-95"
        >
          {isBuffering ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-5 h-5 fill-current" />
          ) : (
            <Play className="w-5 h-5 fill-current" />
          )}
        </button>
      </div>
    </div>
  );
};
