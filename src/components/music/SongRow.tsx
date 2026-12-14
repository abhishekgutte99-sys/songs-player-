import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Heart,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  PlayCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext';
import { usePlayer } from '../../context/PlayerContext';
import type { Song } from '../../types/music';
import { formatTime } from '../../utils/formatTime';
import { ArtworkImage } from '../common/ArtworkImage';

interface SongRowProps {
  song: Song;
  index: number;
  contextQueue?: Song[];
  showAlbum?: boolean;
  onRemoveFromPlaylist?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

export const SongRow: React.FC<SongRowProps> = ({
  song,
  index,
  contextQueue,
  showAlbum = true,
  onRemoveFromPlaylist,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}) => {
  const { currentSong, isPlaying, playSong, togglePlayPause, addToQueue, playNext } = usePlayer();
  const { isLiked, toggleLikeSong, userPlaylists, addSongToPlaylist } = useLibrary();
  const [menuOpen, setMenuOpen] = useState(false);

  const isCurrent = currentSong?.id === song.id;
  const liked = isLiked(song.id);

  const handleRowPlay = () => {
    if (isCurrent) {
      togglePlayPause();
    } else {
      playSong(song, contextQueue);
    }
  };

  return (
    <div
      className={`group relative flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${
        isCurrent ? 'bg-violet-600/14' : 'hover:bg-white/[0.04]'
      }`}
    >
      {/* Index / Play button */}
      <button
        type="button"
        onClick={handleRowPlay}
        aria-label={isCurrent && isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
        className="w-8 h-8 flex items-center justify-center shrink-0 text-xs font-mono-tabular text-[#9893AC] hover:text-white"
      >
        {isCurrent && isPlaying ? (
          <span className="flex items-end gap-[2px] h-3.5" aria-hidden="true">
            <span className="w-[3px] h-3 bg-violet-400 rounded-full animate-soundwave" />
            <span
              className="w-[3px] h-3.5 bg-violet-300 rounded-full animate-soundwave"
              style={{ animationDelay: '0.18s' }}
            />
            <span
              className="w-[3px] h-2.5 bg-blue-400 rounded-full animate-soundwave"
              style={{ animationDelay: '0.32s' }}
            />
          </span>
        ) : (
          <>
            <span className="group-hover:hidden">{index + 1}</span>
            <span className="hidden group-hover:flex items-center justify-center text-white">
              {isCurrent && isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            </span>
          </>
        )}
      </button>

      {/* Artwork + Title & Artist */}
      <button
        type="button"
        onClick={handleRowPlay}
        className="flex items-center gap-3 min-w-0 flex-1 text-left"
      >
        <ArtworkImage
          src={song.coverUrl}
          alt={song.title}
          accentColor={song.accentColor}
          className="w-10 h-10 shrink-0"
          rounded="md"
        />
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-medium truncate ${isCurrent ? 'text-violet-300' : 'text-white'}`}>
            {song.title}
          </p>
          <p className="text-xs text-[#9893AC] truncate">
            {song.artist}
            <span aria-hidden="true"> · </span>
            {song.genre}
          </p>
        </div>
      </button>

      {/* Album column (desktop) */}
      {showAlbum && (
        <span className="hidden lg:block w-44 text-xs text-[#9893AC] truncate">
          {song.album}
        </span>
      )}

      {/* Optional Reorder Controls for editable playlists */}
      {(onMoveUp || onMoveDown) && (
        <div className="hidden sm:flex items-center gap-0.5">
          {onMoveUp && (
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={onMoveUp}
              aria-label={`Move ${song.title} up`}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/8 disabled:opacity-20"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}
          {onMoveDown && (
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={onMoveDown}
              aria-label={`Move ${song.title} down`}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/8 disabled:opacity-20"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Like button */}
      <button
        type="button"
        onClick={() => void toggleLikeSong(song.id)}
        aria-label={liked ? `Unlike ${song.title}` : `Like ${song.title}`}
        aria-pressed={liked}
        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${
          liked ? 'text-violet-400' : 'text-[#9893AC] hover:text-white'
        }`}
      >
        <Heart className={`w-4 h-4 ${liked ? 'fill-violet-400' : ''}`} />
      </button>

      {/* Duration */}
      <span className="text-xs font-mono-tabular text-[#9893AC] w-11 text-right shrink-0">
        {formatTime(song.duration)}
      </span>

      {/* Actions Popover */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label={`More options for ${song.title}`}
          aria-expanded={menuOpen}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/8 transition-colors"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {menuOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
            <div className="absolute right-0 top-10 z-50 w-52 rounded-xl bg-[#181426] border border-white/10 p-1.5 shadow-2xl space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  playNext(song);
                  setMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-white/8 transition-colors text-left"
              >
                <PlayCircle className="w-3.5 h-3.5 text-violet-400" />
                Play Next
              </button>
              <button
                type="button"
                onClick={() => {
                  addToQueue(song);
                  setMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-white/8 transition-colors text-left"
              >
                <ListPlus className="w-3.5 h-3.5 text-violet-400" />
                Add to Queue
              </button>

              {userPlaylists.length > 0 && (
                <div className="border-t border-white/8 mt-1 pt-1">
                  <p className="px-3 py-1 text-[11px] text-[#9893AC]">Add to Playlist</p>
                  {userPlaylists.slice(0, 6).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        void addSongToPlaylist(pl.id, song.id);
                        setMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-zinc-200 hover:bg-white/8 truncate text-left"
                    >
                      <Plus className="w-3 h-3 text-violet-400 shrink-0" />
                      <span className="truncate">{pl.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {onRemoveFromPlaylist && (
                <div className="border-t border-white/8 mt-1 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveFromPlaylist();
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 text-left"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove from Playlist
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
