import React, { useMemo, useState } from 'react';
import { ArrowRight, Maximize2, Pause, Play } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ArtworkImage } from '../components/common/ArtworkImage';
import { MediaCard } from '../components/music/MediaCard';
import { MoodSelector } from '../components/music/MoodSelector';
import { SongRow } from '../components/music/SongRow';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { ARTWORK } from '../data/catalog';
import type { MoodType } from '../types/music';
import { formatListenersCount, formatTime, getTimeOfDayGreeting } from '../utils/formatTime';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { songs, artists, albums, featuredPlaylists, history, getSongById } = useLibrary();
  const { currentSong, isPlaying, playSong, playPlaylist, togglePlayPause } = usePlayer();
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);

  const greeting = getTimeOfDayGreeting();
  const firstName = profile?.displayName ? profile.displayName.split(' ')[0] : '';

  const heroTrack = useMemo(
    () => songs.find((s) => s.featured) || songs[0],
    [songs],
  );

  const recentlyPlayedSongs = useMemo(() => {
    const seen = new Set<string>();
    const list = [];
    for (const entry of history) {
      if (seen.has(entry.songId)) continue;
      const found = getSongById(entry.songId);
      if (found) {
        seen.add(entry.songId);
        list.push(found);
      }
      if (list.length >= 6) break;
    }
    return list;
  }, [history, getSongById]);

  const moodFilteredSongs = useMemo(() => {
    if (!selectedMood) return songs.slice(0, 6);
    return songs.filter((s) => s.moods.includes(selectedMood));
  }, [songs, selectedMood]);

  const trendingSongs = useMemo(
    () => [...songs].sort((a, b) => b.trendingScore - a.trendingScore).slice(0, 6),
    [songs],
  );

  const newReleases = useMemo(
    () => [...albums].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate)),
    [albums],
  );

  const isHeroPlaying = currentSong?.id === heroTrack?.id && isPlaying;

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pt-6 md:pt-8 space-y-10">
      {/* Greeting & Quick Context */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
            {greeting}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="text-sm text-[#9893AC] mt-1">
            Feel Every Beat. Live Every Moment.
          </p>
        </div>
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-white transition-colors whitespace-nowrap"
        >
          Explore Charts &amp; Genres
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Dominant Visual Anchor: Featured Showcase */}
      {heroTrack && (
        <section
          aria-label="Featured Release"
          className="relative rounded-3xl overflow-hidden border border-white/10 min-h-[280px] md:min-h-[320px] flex items-end"
        >
          <ArtworkImage
            src={ARTWORK.hero}
            alt={heroTrack.title}
            accentColor={heroTrack.accentColor}
            rounded="2xl"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#09080D] via-[#09080D]/70 to-[#09080D]/20"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#09080D]/90 via-[#09080D]/45 to-transparent"
            aria-hidden="true"
          />

          <div className="relative z-10 w-full p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl space-y-2.5">
              <p className="text-xs font-medium text-violet-300">Featured Studio Spotlight</p>
              <h2 className="font-display text-3xl md:text-4xl font-extrabold text-white leading-tight">
                {heroTrack.title}
              </h2>
              <p className="text-sm text-[#D6D2E4] leading-relaxed">{heroTrack.description}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#B7B2C8] pt-1">
                <span>{heroTrack.artist}</span>
                <span aria-hidden="true">·</span>
                <span>{heroTrack.album}</span>
                <span aria-hidden="true">·</span>
                <span>{heroTrack.genre}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{formatTime(heroTrack.duration)}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => (isHeroPlaying ? togglePlayPause() : playSong(heroTrack, songs))}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors shadow-lg shadow-violet-900/30 whitespace-nowrap"
              >
                {isHeroPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    Pause Track
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    Play Now
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentSong?.id !== heroTrack.id) playSong(heroTrack, songs);
                  navigate('/now-playing');
                }}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/16 backdrop-blur-md text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Maximize2 className="w-4 h-4" />
                Full Player
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Recently Played */}
      {recentlyPlayedSongs.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">Recently Played</h2>
            <Link to="/library?tab=recent" className="text-xs text-[#9893AC] hover:text-white transition-colors">
              View history
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {recentlyPlayedSongs.map((track) => (
              <MediaCard
                key={track.id}
                title={track.title}
                subtitle={track.artist}
                imageUrl={track.coverUrl}
                accentColor={track.accentColor}
                isPlaying={currentSong?.id === track.id && isPlaying}
                onPlay={() =>
                  currentSong?.id === track.id ? togglePlayPause() : playSong(track, recentlyPlayedSongs)
                }
                onClick={() => playSong(track, recentlyPlayedSongs)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Made for You + Interactive Mood Selector */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {selectedMood ? `${selectedMood} Picks` : 'Made for You'}
            </h2>
            <p className="text-xs text-[#9893AC] mt-0.5">
              Choose a mood to match the moment
            </p>
          </div>
        </div>

        <MoodSelector selectedMood={selectedMood} onSelect={setSelectedMood} />

        {moodFilteredSongs.length === 0 ? (
          <div className="rounded-2xl bg-[#12101A] border border-white/8 p-8 text-center">
            <p className="text-sm text-[#9893AC]">No tracks tagged for this mood yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {moodFilteredSongs.map((track) => (
              <MediaCard
                key={track.id}
                title={track.title}
                subtitle={`${track.artist} · ${track.genre}`}
                imageUrl={track.coverUrl}
                accentColor={track.accentColor}
                isPlaying={currentSong?.id === track.id && isPlaying}
                onPlay={() =>
                  currentSong?.id === track.id ? togglePlayPause() : playSong(track, moodFilteredSongs)
                }
                onClick={() => playSong(track, moodFilteredSongs)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Trending Songs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Trending Now</h2>
            <p className="text-xs text-[#9893AC] mt-0.5">Most replayed cuts across VYBE</p>
          </div>
          <button
            type="button"
            onClick={() => playPlaylist(trendingSongs, 0)}
            className="text-xs font-medium text-violet-300 hover:text-white transition-colors"
          >
            Play all
          </button>
        </div>

        <div className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
          {trendingSongs.map((song, idx) => (
            <SongRow key={song.id} song={song} index={idx} contextQueue={trendingSongs} />
          ))}
        </div>
      </section>

      {/* Mood-Based Featured Playlists */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Mood Collections</h2>
            <p className="text-xs text-[#9893AC] mt-0.5">Curated sequences for every hour</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredPlaylists.map((pl) => {
            const plSongs = pl.songIds
              .map((id) => getSongById(id))
              .filter((s): s is NonNullable<typeof s> => Boolean(s));
            return (
              <MediaCard
                key={pl.id}
                title={pl.name}
                subtitle={`${pl.mood || 'Curated'} · ${plSongs.length} tracks`}
                imageUrl={pl.coverUrl}
                onPlay={() => playPlaylist(plSongs, 0)}
                onClick={() => navigate(`/playlist/${pl.id}`)}
              />
            );
          })}
        </div>
      </section>

      {/* Popular Artists */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">Popular Artists</h2>
          <Link to="/explore" className="text-xs text-[#9893AC] hover:text-white transition-colors">
            See all
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
          {artists.slice(0, 6).map((artist) => {
            const artistTracks = songs.filter((s) => s.artistId === artist.id || s.artist === artist.name);
            return (
              <MediaCard
                key={artist.id}
                title={artist.name}
                subtitle={`${artist.genre} · ${formatListenersCount(artist.monthlyListeners)}`}
                imageUrl={artist.imageUrl}
                accentColor={artist.accentColor}
                circular
                onPlay={artistTracks.length > 0 ? () => playPlaylist(artistTracks, 0) : undefined}
                onClick={() => navigate(`/search?q=${encodeURIComponent(artist.name)}`)}
              />
            );
          })}
        </div>
      </section>

      {/* New Releases & Recommended Albums */}
      <section className="space-y-4 pb-6">
        <h2 className="font-display text-xl font-bold text-white">New Releases &amp; Albums</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {newReleases.slice(0, 6).map((album) => {
            const albumTracks = songs.filter((s) => s.albumId === album.id || s.album === album.title);
            return (
              <MediaCard
                key={album.id}
                title={album.title}
                subtitle={`${album.artist} · ${album.releaseDate.slice(0, 4)}`}
                imageUrl={album.coverUrl}
                accentColor={album.accentColor}
                onPlay={albumTracks.length > 0 ? () => playPlaylist(albumTracks, 0) : undefined}
                onClick={() => navigate(`/search?q=${encodeURIComponent(album.title)}`)}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default Home;
