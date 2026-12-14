import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Clock, Disc3, Heart, ListMusic, Play, Plus, UserCheck } from 'lucide-react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { ArtworkImage } from '../components/common/ArtworkImage';
import { MediaCard } from '../components/music/MediaCard';
import { SongRow } from '../components/music/SongRow';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { formatListenersCount } from '../utils/formatTime';

type LibraryTab = 'playlists' | 'liked' | 'albums' | 'artists' | 'recent';

const Library: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const outletCtx = useOutletContext<{ openCreatePlaylist?: () => void }>();

  const tabParam = (searchParams.get('tab') as LibraryTab) || 'playlists';
  const [activeTab, setActiveTab] = useState<LibraryTab>(tabParam);

  useEffect(() => {
    const t = searchParams.get('tab') as LibraryTab | null;
    if (t && ['playlists', 'liked', 'albums', 'artists', 'recent'].includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  const { user } = useAuth();
  const {
    songs,
    albums,
    artists,
    userPlaylists,
    likedSongIds,
    savedAlbumIds,
    followedArtistIds,
    history,
    getSongById,
    toggleSaveAlbum,
    toggleFollowArtist,
  } = useLibrary();
  const { playPlaylist } = usePlayer();

  const likedSongs = useMemo(
    () => likedSongIds.map((id) => getSongById(id)).filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [likedSongIds, getSongById],
  );

  const savedAlbums = useMemo(
    () => albums.filter((a) => savedAlbumIds.includes(a.id)),
    [albums, savedAlbumIds],
  );

  const followedArtists = useMemo(
    () => artists.filter((a) => followedArtistIds.includes(a.id)),
    [artists, followedArtistIds],
  );

  const recentSongs = useMemo(() => {
    const list = [];
    for (const h of history) {
      const s = getSongById(h.songId);
      if (s) list.push({ song: s, playedAt: h.playedAt, id: h.id });
    }
    return list;
  }, [history, getSongById]);

  const selectTab = (tab: LibraryTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pt-6 md:pt-8 space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Your Library</h1>
          <p className="text-sm text-[#9893AC] mt-1">
            {user
              ? 'Synced with your VYBE cloud account'
              : 'Guest mode — stored locally in this browser. Sign in to sync across devices.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => outletCtx?.openCreatePlaylist?.()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          New Playlist
        </button>
      </div>

      {/* Library Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Library sections">
        {(
          [
            { id: 'playlists', label: `Playlists (${userPlaylists.length})`, icon: ListMusic },
            { id: 'liked', label: `Liked Songs (${likedSongs.length})`, icon: Heart },
            { id: 'albums', label: `Saved Albums (${savedAlbums.length})`, icon: Disc3 },
            { id: 'artists', label: `Artists (${followedArtists.length})`, icon: UserCheck },
            { id: 'recent', label: `History (${recentSongs.length})`, icon: Clock },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#14111E] text-[#B7B2C8] hover:text-white hover:bg-white/8 border border-white/[0.06]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Playlists Tab */}
      {activeTab === 'playlists' && (
        <div>
          {userPlaylists.length === 0 ? (
            <div className="rounded-2xl bg-[#12101A] border border-white/8 p-10 text-center space-y-3">
              <ListMusic className="w-9 h-9 text-violet-400 mx-auto" />
              <h2 className="font-display text-lg font-semibold text-white">Create your first playlist</h2>
              <p className="text-sm text-[#9893AC] max-w-md mx-auto">
                Organize tracks by mood, moment, or genre. Add songs, reorder them, and customize cover art anytime.
              </p>
              <button
                type="button"
                onClick={() => outletCtx?.openCreatePlaylist?.()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Playlist
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {userPlaylists.map((pl) => {
                const tracks = pl.songIds
                  .map((id) => getSongById(id))
                  .filter((s): s is NonNullable<typeof s> => Boolean(s));
                return (
                  <MediaCard
                    key={pl.id}
                    title={pl.name}
                    subtitle={`${tracks.length} track${tracks.length === 1 ? '' : 's'}${pl.mood ? ` · ${pl.mood}` : ''}`}
                    imageUrl={pl.coverUrl}
                    onPlay={tracks.length > 0 ? () => playPlaylist(tracks, 0) : undefined}
                    onClick={() => navigate(`/playlist/${pl.id}`)}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Liked Songs Tab */}
      {activeTab === 'liked' && (
        <div className="space-y-4">
          {likedSongs.length > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#9893AC] tabular-nums">{likedSongs.length} liked songs</p>
              <button
                type="button"
                onClick={() => playPlaylist(likedSongs, 0)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Play All
              </button>
            </div>
          )}
          {likedSongs.length === 0 ? (
            <div className="rounded-2xl bg-[#12101A] border border-white/8 p-10 text-center space-y-2">
              <Heart className="w-8 h-8 text-[#6F6A85] mx-auto" />
              <p className="text-base font-semibold text-white">No liked songs yet</p>
              <p className="text-sm text-[#9893AC]">Tap the heart icon on any track to keep it here.</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
              {likedSongs.map((song, idx) => (
                <SongRow key={song.id} song={song} index={idx} contextQueue={likedSongs} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saved Albums Tab */}
      {activeTab === 'albums' && (
        <div>
          {savedAlbums.length === 0 ? (
            <div className="rounded-2xl bg-[#12101A] border border-white/8 p-10 text-center space-y-2">
              <Bookmark className="w-8 h-8 text-[#6F6A85] mx-auto" />
              <p className="text-base font-semibold text-white">No saved albums yet</p>
              <p className="text-sm text-[#9893AC]">Save albums from Explore to build your collection.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedAlbums.map((album) => {
                const tracks = songs.filter((s) => s.albumId === album.id || s.album === album.title);
                return (
                  <div
                    key={album.id}
                    className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#12101A] border border-white/[0.06]"
                  >
                    <ArtworkImage
                      src={album.coverUrl}
                      alt={album.title}
                      accentColor={album.accentColor}
                      className="w-18 h-18 shrink-0"
                      rounded="xl"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm font-semibold text-white truncate">{album.title}</h3>
                      <p className="text-xs text-[#9893AC] truncate">{album.artist} · {album.genre}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => tracks.length > 0 && playPlaylist(tracks, 0)}
                          className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium"
                        >
                          Play
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleSaveAlbum(album.id)}
                          className="px-3 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-[#B7B2C8] text-xs font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Followed Artists Tab */}
      {activeTab === 'artists' && (
        <div>
          {followedArtists.length === 0 ? (
            <div className="rounded-2xl bg-[#12101A] border border-white/8 p-10 text-center space-y-2">
              <UserCheck className="w-8 h-8 text-[#6F6A85] mx-auto" />
              <p className="text-base font-semibold text-white">Not following any artists yet</p>
              <p className="text-sm text-[#9893AC]">Follow your favorite artists in Explore.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {followedArtists.map((artist) => {
                const tracks = songs.filter((s) => s.artistId === artist.id || s.artist === artist.name);
                return (
                  <div
                    key={artist.id}
                    className="p-4 rounded-2xl bg-[#12101A] border border-white/[0.06] flex flex-col gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <ArtworkImage
                        src={artist.imageUrl}
                        alt={artist.name}
                        accentColor={artist.accentColor}
                        rounded="full"
                        className="w-14 h-14 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-semibold text-white truncate">{artist.name}</h3>
                        <p className="text-xs text-[#9893AC] truncate">
                          {artist.genre} · {formatListenersCount(artist.monthlyListeners)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => tracks.length > 0 && playPlaylist(tracks, 0)}
                        className="flex-1 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium"
                      >
                        Play
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleFollowArtist(artist.id)}
                        className="px-3 py-2 rounded-lg bg-white/6 hover:bg-white/12 text-[#B7B2C8] text-xs font-medium"
                      >
                        Unfollow
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Recently Played / History Tab */}
      {activeTab === 'recent' && (
        <div>
          {recentSongs.length === 0 ? (
            <div className="rounded-2xl bg-[#12101A] border border-white/8 p-10 text-center space-y-2">
              <Clock className="w-8 h-8 text-[#6F6A85] mx-auto" />
              <p className="text-base font-semibold text-white">No listening history yet</p>
              <p className="text-sm text-[#9893AC]">Play any song to track your recent sessions and stats.</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
              {recentSongs.map((item, idx) => (
                <SongRow
                  key={item.id}
                  song={item.song}
                  index={idx}
                  contextQueue={recentSongs.map((r) => r.song)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Library;
