import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Play, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ArtworkImage } from '../components/common/ArtworkImage';
import { MediaCard } from '../components/music/MediaCard';
import { MoodSelector } from '../components/music/MoodSelector';
import { SongRow } from '../components/music/SongRow';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { MoodType } from '../types/music';
import { formatListenersCount } from '../utils/formatTime';

const Explore: React.FC = () => {
  const navigate = useNavigate();
  const {
    songs,
    artists,
    albums,
    genres,
    featuredPlaylists,
    isAlbumSaved,
    toggleSaveAlbum,
    isArtistFollowed,
    toggleFollowArtist,
    getSongById,
  } = useLibrary();
  const { playPlaylist } = usePlayer();

  const [activeGenre, setActiveGenre] = useState<string | null>(null);
  const [activeMood, setActiveMood] = useState<MoodType | null>(null);

  const filteredSongs = useMemo(() => {
    return songs
      .filter((song) => {
        const matchesGenre =
          !activeGenre || song.genre.toLowerCase() === activeGenre.toLowerCase();
        const matchesMood = !activeMood || song.moods.includes(activeMood);
        return matchesGenre && matchesMood;
      })
      .sort((a, b) => b.trendingScore - a.trendingScore);
  }, [songs, activeGenre, activeMood]);

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pt-6 md:pt-8 space-y-10 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Explore</h1>
          <p className="text-sm text-[#9893AC] mt-1">
            Browse top charts, 14 global &amp; regional genres, moods, and rising artists
          </p>
        </div>
        {(activeGenre || activeMood) && (
          <button
            type="button"
            onClick={() => {
              setActiveGenre(null);
              setActiveMood(null);
            }}
            className="text-xs font-medium text-violet-300 hover:text-white transition-colors"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* 14 Genres Directory */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">Genres</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {genres.map((g) => {
            const selected = activeGenre === g.name;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGenre(selected ? null : g.name)}
                aria-pressed={selected}
                className={`relative overflow-hidden text-left p-3.5 rounded-2xl border transition-all ${
                  selected
                    ? 'border-violet-400 bg-violet-600/20'
                    : 'border-white/[0.07] bg-[#12101A] hover:bg-[#191624]'
                }`}
              >
                <span
                  className="block w-8 h-1 rounded-full mb-3"
                  style={{ backgroundColor: g.accentColor }}
                  aria-hidden="true"
                />
                <p className="font-display text-sm font-semibold text-white truncate">{g.name}</p>
                <p className="text-[11px] text-[#9893AC] line-clamp-2 mt-1 leading-snug">{g.tagline}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mood Filter + Top Charts */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {activeGenre || activeMood
                ? `${activeGenre || ''}${activeGenre && activeMood ? ' · ' : ''}${activeMood || ''} Tracks`
                : 'Top Charts'}
            </h2>
            <p className="text-xs text-[#9893AC] mt-0.5 tabular-nums">
              {filteredSongs.length} playable track{filteredSongs.length === 1 ? '' : 's'}
            </p>
          </div>
          {filteredSongs.length > 0 && (
            <button
              type="button"
              onClick={() => playPlaylist(filteredSongs, 0)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play Chart
            </button>
          )}
        </div>

        <MoodSelector selectedMood={activeMood} onSelect={setActiveMood} />

        {filteredSongs.length === 0 ? (
          <div className="rounded-2xl bg-[#12101A] border border-white/8 p-8 text-center space-y-2">
            <p className="text-sm text-white font-medium">No tracks match this genre and mood combination</p>
            <p className="text-xs text-[#9893AC]">
              Try clearing one of the filters or add a track in the Admin Dashboard.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
            {filteredSongs.map((song, idx) => (
              <SongRow key={song.id} song={song} index={idx} contextQueue={filteredSongs} />
            ))}
          </div>
        )}
      </section>

      {/* New Releases with Save Album action */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">New Releases</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {albums.map((album) => {
            const saved = isAlbumSaved(album.id);
            const albumSongs = songs.filter((s) => s.albumId === album.id || s.album === album.title);
            return (
              <div
                key={album.id}
                className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#12101A] border border-white/[0.06] hover:bg-[#191624] transition-colors"
              >
                <ArtworkImage
                  src={album.coverUrl}
                  alt={album.title}
                  accentColor={album.accentColor}
                  className="w-20 h-20 shrink-0"
                  rounded="xl"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-display text-sm font-semibold text-white truncate">{album.title}</h3>
                  <p className="text-xs text-[#9893AC] truncate">
                    {album.artist} · {album.genre} · {album.releaseDate.slice(0, 4)}
                  </p>
                  <div className="flex items-center gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={() => albumSongs.length > 0 && playPlaylist(albumSongs, 0)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Play
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleSaveAlbum(album.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        saved
                          ? 'bg-violet-600/18 border-violet-500/40 text-violet-200'
                          : 'bg-white/5 border-white/10 text-[#B7B2C8] hover:text-white'
                      }`}
                    >
                      {saved ? <Check className="w-3 h-3" /> : <Bookmark className="w-3 h-3" />}
                      {saved ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Popular Artists with Follow action */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">Popular Artists</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {artists.map((artist) => {
            const followed = isArtistFollowed(artist.id);
            const artistTracks = songs.filter((s) => s.artistId === artist.id || s.artist === artist.name);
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
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-semibold text-white truncate">{artist.name}</h3>
                    <p className="text-xs text-[#9893AC] truncate">
                      {artist.genre} · {formatListenersCount(artist.monthlyListeners)} monthly
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#9893AC] line-clamp-2 leading-relaxed">{artist.bio}</p>
                <div className="flex items-center gap-2 mt-auto pt-1">
                  <button
                    type="button"
                    onClick={() => artistTracks.length > 0 && playPlaylist(artistTracks, 0)}
                    className="flex-1 py-2 rounded-lg bg-white/8 hover:bg-white/14 text-white text-xs font-medium transition-colors"
                  >
                    Play Artist
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleFollowArtist(artist.id)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      followed
                        ? 'bg-violet-600/20 text-violet-200 border border-violet-500/35'
                        : 'bg-violet-600 hover:bg-violet-500 text-white'
                    }`}
                  >
                    {followed ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                    {followed ? 'Following' : 'Follow'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mood Collections */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">Curated Playlists</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {featuredPlaylists.map((pl) => {
            const plTracks = pl.songIds
              .map((id) => getSongById(id))
              .filter((s): s is NonNullable<typeof s> => Boolean(s));
            return (
              <MediaCard
                key={pl.id}
                title={pl.name}
                subtitle={`${pl.mood || 'Editorial'} · ${plTracks.length} tracks`}
                imageUrl={pl.coverUrl}
                onPlay={() => playPlaylist(plTracks, 0)}
                onClick={() => navigate(`/playlist/${pl.id}`)}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default Explore;
