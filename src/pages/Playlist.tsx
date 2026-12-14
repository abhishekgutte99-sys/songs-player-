import React, { useMemo, useState } from 'react';
import { ArrowLeft, Edit3, Play, Plus, Shuffle, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArtworkImage } from '../components/common/ArtworkImage';
import { SongRow } from '../components/music/SongRow';
import { PlaylistModal } from '../components/playlist/PlaylistModal';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { formatTime } from '../utils/formatTime';

const PlaylistPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const {
    allPlaylists,
    songs,
    getSongById,
    updatePlaylist,
    deletePlaylist,
    addSongToPlaylist,
    removeSongFromPlaylist,
    reorderPlaylistSongs,
  } = useLibrary();
  const { playPlaylist } = usePlayer();

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showAddSongs, setShowAddSongs] = useState(false);
  const [addSearch, setAddSearch] = useState('');

  const playlist = useMemo(
    () => allPlaylists.find((p) => p.id === id),
    [allPlaylists, id],
  );

  const playlistSongs = useMemo(() => {
    if (!playlist) return [];
    return playlist.songIds
      .map((songId) => getSongById(songId))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [playlist, getSongById]);

  const totalDuration = useMemo(
    () => playlistSongs.reduce((acc, s) => acc + s.duration, 0),
    [playlistSongs],
  );

  const canEdit = Boolean(
    playlist &&
      ((playlist.ownerId === 'guest' && !user) ||
        (user && playlist.ownerId === user.uid) ||
        (isAdmin && playlist.ownerId !== 'vybe-editorial')),
  );

  const addableSongs = useMemo(() => {
    if (!playlist) return [];
    const q = addSearch.trim().toLowerCase();
    return songs.filter((s) => {
      if (playlist.songIds.includes(s.id)) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        s.genre.toLowerCase().includes(q)
      );
    });
  }, [songs, playlist, addSearch]);

  if (!playlist) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Playlist not found</h1>
        <p className="text-sm text-[#9893AC]">This playlist may have been deleted or moved.</p>
        <button
          type="button"
          onClick={() => navigate('/library')}
          className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium"
        >
          Back to Library
        </button>
      </div>
    );
  }

  const handleShufflePlay = () => {
    if (playlistSongs.length === 0) return;
    const shuffled = [...playlistSongs].sort(() => Math.random() - 0.5);
    playPlaylist(shuffled, 0);
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pt-6 md:pt-8 space-y-8 pb-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#9893AC] hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Playlist Header */}
      <section className="flex flex-col sm:flex-row items-start sm:items-end gap-6 p-6 rounded-3xl bg-gradient-to-br from-[#1A142B] via-[#12101A] to-[#0E0C15] border border-white/8">
        <ArtworkImage
          src={playlist.coverUrl}
          alt={playlist.name}
          className="w-40 h-40 sm:w-48 sm:h-48 shrink-0 shadow-2xl"
          rounded="2xl"
        />
        <div className="flex-1 min-w-0 space-y-3">
          <p className="text-xs font-medium text-violet-300">
            {playlist.isFeatured ? 'Featured Collection' : 'Personal Playlist'}
            {playlist.mood ? ` · ${playlist.mood}` : ''}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white break-words">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-sm text-[#B7B2C8] max-w-2xl leading-relaxed">{playlist.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9893AC] tabular-nums">
            <span>{playlistSongs.length} track{playlistSongs.length === 1 ? '' : 's'}</span>
            <span aria-hidden="true">·</span>
            <span>{formatTime(totalDuration)} total</span>
            <span aria-hidden="true">·</span>
            <span>{playlist.isPublic ? 'Public' : 'Private'}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              disabled={playlistSongs.length === 0}
              onClick={() => playPlaylist(playlistSongs, 0)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-sm font-semibold transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              Play All
            </button>

            <button
              type="button"
              disabled={playlistSongs.length === 0}
              onClick={handleShufflePlay}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 disabled:opacity-40 text-white text-sm font-medium transition-colors"
            >
              <Shuffle className="w-4 h-4" />
              Shuffle
            </button>

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/6 hover:bg-white/12 text-[#D6D2E4] text-sm font-medium transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddSongs((v) => !v)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600/18 hover:bg-violet-600/28 border border-violet-500/30 text-violet-200 text-sm font-medium transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Songs
                </button>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-rose-400 hover:bg-rose-500/12 text-sm font-medium transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30">
                    <span className="text-xs text-rose-200">Delete playlist?</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await deletePlaylist(playlist.id);
                        navigate('/library');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1 text-xs text-zinc-300 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Track List */}
      <section className="space-y-3">
        {playlistSongs.length === 0 ? (
          <div className="rounded-2xl bg-[#12101A] border border-white/8 p-10 text-center space-y-3">
            <p className="text-base font-semibold text-white">This playlist has no tracks yet</p>
            <p className="text-sm text-[#9893AC]">Add songs from the catalog below to start listening.</p>
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowAddSongs(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Browse Tracks to Add
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
            {playlistSongs.map((song, idx) => (
              <SongRow
                key={`${song.id}-${idx}`}
                song={song}
                index={idx}
                contextQueue={playlistSongs}
                onRemoveFromPlaylist={
                  canEdit ? () => void removeSongFromPlaylist(playlist.id, song.id) : undefined
                }
                onMoveUp={canEdit ? () => void reorderPlaylistSongs(playlist.id, idx, idx - 1) : undefined}
                onMoveDown={canEdit ? () => void reorderPlaylistSongs(playlist.id, idx, idx + 1) : undefined}
                canMoveUp={idx > 0}
                canMoveDown={idx < playlistSongs.length - 1}
              />
            ))}
          </div>
        )}
      </section>

      {/* Inline Add Songs Panel */}
      {canEdit && showAddSongs && (
        <section className="rounded-2xl bg-[#12101A] border border-white/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-white">Add Tracks to {playlist.name}</h2>
            <input
              type="search"
              value={addSearch}
              onChange={(e) => setAddSearch(e.target.value)}
              placeholder="Filter catalog..."
              className="px-3.5 py-2 rounded-xl bg-[#0B0912] border border-white/10 text-xs text-white placeholder-[#7A758F] focus:outline-none focus:border-violet-500 w-full sm:w-64"
            />
          </div>

          {addableSongs.length === 0 ? (
            <p className="text-xs text-[#9893AC] py-4 text-center">
              All matching tracks are already in this playlist.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.05] max-h-80 overflow-y-auto">
              {addableSongs.map((track) => (
                <div key={track.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <ArtworkImage
                      src={track.coverUrl}
                      alt={track.title}
                      accentColor={track.accentColor}
                      className="w-10 h-10 shrink-0"
                      rounded="md"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{track.title}</p>
                      <p className="text-xs text-[#9893AC] truncate">
                        {track.artist} · {track.genre}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void addSongToPlaylist(playlist.id, track.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600 text-violet-200 hover:text-white text-xs font-medium transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <PlaylistModal
        open={editOpen}
        initialPlaylist={playlist}
        onClose={() => setEditOpen(false)}
        onSubmit={async (data) => {
          await updatePlaylist(playlist.id, data);
        }}
      />
    </div>
  );
};

export default PlaylistPage;
