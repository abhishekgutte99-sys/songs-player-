import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Search as SearchIcon, TrendingUp, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MediaCard } from '../components/music/MediaCard';
import { SongRow } from '../components/music/SongRow';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { POPULAR_SEARCHES } from '../data/catalog';
import { formatListenersCount } from '../utils/formatTime';

type SearchCategory = 'all' | 'songs' | 'artists' | 'albums' | 'playlists';

const Search: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [queryText, setQueryText] = useState(initialQuery);
  const [category, setCategory] = useState<SearchCategory>('all');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const {
    songs,
    artists,
    albums,
    genres,
    allPlaylists,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    getSongById,
  } = useLibrary();
  const { playPlaylist } = usePlayer();

  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    if (paramQ !== queryText) setQueryText(paramQ);
  }, [searchParams]);

  const normalized = queryText.trim().toLowerCase();

  const matchedSongs = useMemo(() => {
    if (!normalized) return [];
    return songs.filter(
      (s) =>
        s.title.toLowerCase().includes(normalized) ||
        s.artist.toLowerCase().includes(normalized) ||
        s.album.toLowerCase().includes(normalized) ||
        s.genre.toLowerCase().includes(normalized) ||
        s.moods.some((m) => m.toLowerCase().includes(normalized)),
    );
  }, [songs, normalized]);

  const matchedArtists = useMemo(() => {
    if (!normalized) return [];
    return artists.filter(
      (a) =>
        a.name.toLowerCase().includes(normalized) ||
        a.genre.toLowerCase().includes(normalized),
    );
  }, [artists, normalized]);

  const matchedAlbums = useMemo(() => {
    if (!normalized) return [];
    return albums.filter(
      (al) =>
        al.title.toLowerCase().includes(normalized) ||
        al.artist.toLowerCase().includes(normalized) ||
        al.genre.toLowerCase().includes(normalized),
    );
  }, [albums, normalized]);

  const matchedPlaylists = useMemo(() => {
    if (!normalized) return [];
    return allPlaylists.filter(
      (pl) =>
        pl.name.toLowerCase().includes(normalized) ||
        pl.mood.toLowerCase().includes(normalized) ||
        pl.description.toLowerCase().includes(normalized),
    );
  }, [allPlaylists, normalized]);

  const instantSuggestions = useMemo(() => {
    if (!normalized) return [];
    const set = new Set<string>();
    songs.forEach((s) => {
      if (s.title.toLowerCase().includes(normalized)) set.add(s.title);
      if (s.artist.toLowerCase().includes(normalized)) set.add(s.artist);
      if (s.genre.toLowerCase().includes(normalized)) set.add(s.genre);
    });
    genres.forEach((g) => {
      if (g.name.toLowerCase().includes(normalized)) set.add(g.name);
    });
    return Array.from(set).slice(0, 6);
  }, [normalized, songs, genres]);

  const applySearch = (term: string) => {
    setQueryText(term);
    setShowSuggestions(false);
    if (term.trim()) {
      addRecentSearch(term);
      setSearchParams({ q: term.trim() });
    } else {
      setSearchParams({});
    }
  };

  const totalMatches =
    matchedSongs.length + matchedArtists.length + matchedAlbums.length + matchedPlaylists.length;

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pt-6 md:pt-8 space-y-8 pb-8">
      <div className="space-y-4">
        <h1 className="font-display text-3xl font-bold text-white">Search</h1>

        {/* Search Input with Instant Suggestions */}
        <div className="relative max-w-2xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applySearch(queryText);
            }}
            className="relative"
          >
            <SearchIcon className="w-4 h-4 text-[#9893AC] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={queryText}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => window.setTimeout(() => setShowSuggestions(false), 160)}
              onChange={(e) => {
                const val = e.target.value;
                setQueryText(val);
                setShowSuggestions(true);
                setSearchParams(val.trim() ? { q: val } : {});
              }}
              placeholder="Search songs, artists, albums, genres, or moods..."
              aria-label="Search music catalog"
              className="w-full pl-11 pr-11 py-3.5 rounded-2xl bg-[#13101D] border border-white/10 text-sm text-white placeholder-[#7A758F] focus:outline-none focus:border-violet-500 transition-colors"
            />
            {queryText && (
              <button
                type="button"
                onClick={() => applySearch('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/8"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>

          {showSuggestions && instantSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-14 z-30 rounded-2xl bg-[#161324] border border-white/10 p-2 shadow-2xl">
              {instantSuggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applySearch(item)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-white/8 text-left transition-colors"
                >
                  <SearchIcon className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span className="truncate">{item}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Empty Query Discovery State: Recent + Popular + Genres */}
      {!normalized ? (
        <div className="space-y-8">
          {recentSearches.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-violet-400" />
                  Recent Searches
                </h2>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs text-[#9893AC] hover:text-white transition-colors"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => applySearch(term)}
                    className="px-3.5 py-2 rounded-lg bg-[#14111E] hover:bg-white/10 border border-white/[0.06] text-xs font-medium text-zinc-200 transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-violet-400" />
              Popular Searches
            </h2>
            <div className="flex flex-wrap gap-2">
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => applySearch(term)}
                  className="px-3.5 py-2 rounded-lg bg-violet-600/12 hover:bg-violet-600/24 border border-violet-500/25 text-xs font-medium text-violet-200 transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-base font-semibold text-white">Browse by Genre</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-3">
              {genres.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => applySearch(g.name)}
                  className="p-3.5 rounded-2xl bg-[#12101A] hover:bg-[#191624] border border-white/[0.06] text-left transition-colors"
                >
                  <span
                    className="block w-7 h-1 rounded-full mb-2.5"
                    style={{ backgroundColor: g.accentColor }}
                  />
                  <span className="font-display text-sm font-semibold text-white">{g.name}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : (
        /* Search Results + Category Filter Tabs */
        <div className="space-y-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                { id: 'all', label: `All (${totalMatches})` },
                { id: 'songs', label: `Songs (${matchedSongs.length})` },
                { id: 'artists', label: `Artists (${matchedArtists.length})` },
                { id: 'albums', label: `Albums (${matchedAlbums.length})` },
                { id: 'playlists', label: `Playlists (${matchedPlaylists.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  category === tab.id
                    ? 'bg-violet-600 text-white'
                    : 'bg-[#14111E] text-[#B7B2C8] hover:text-white hover:bg-white/8'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {totalMatches === 0 ? (
            <div className="rounded-2xl bg-[#12101A] border border-white/8 p-10 text-center space-y-2">
              <p className="text-base font-semibold text-white">No results for &ldquo;{queryText}&rdquo;</p>
              <p className="text-sm text-[#9893AC]">
                Try searching by genre (Bollywood, Lo-fi, Telugu), mood (Late Night, Focus), or artist name.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {(category === 'all' || category === 'songs') && matchedSongs.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-white">Songs</h2>
                  <div className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-2 divide-y divide-white/[0.04]">
                    {matchedSongs.map((song, idx) => (
                      <SongRow key={song.id} song={song} index={idx} contextQueue={matchedSongs} />
                    ))}
                  </div>
                </section>
              )}

              {(category === 'all' || category === 'artists') && matchedArtists.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-white">Artists</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                    {matchedArtists.map((artist) => {
                      const tracks = songs.filter((s) => s.artistId === artist.id || s.artist === artist.name);
                      return (
                        <MediaCard
                          key={artist.id}
                          title={artist.name}
                          subtitle={`${artist.genre} · ${formatListenersCount(artist.monthlyListeners)}`}
                          imageUrl={artist.imageUrl}
                          accentColor={artist.accentColor}
                          circular
                          onPlay={tracks.length > 0 ? () => playPlaylist(tracks, 0) : undefined}
                          onClick={() => applySearch(artist.name)}
                        />
                      );
                    })}
                  </div>
                </section>
              )}

              {(category === 'all' || category === 'albums') && matchedAlbums.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-white">Albums</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                    {matchedAlbums.map((album) => {
                      const tracks = songs.filter((s) => s.albumId === album.id || s.album === album.title);
                      return (
                        <MediaCard
                          key={album.id}
                          title={album.title}
                          subtitle={`${album.artist} · ${album.releaseDate.slice(0, 4)}`}
                          imageUrl={album.coverUrl}
                          accentColor={album.accentColor}
                          onPlay={tracks.length > 0 ? () => playPlaylist(tracks, 0) : undefined}
                          onClick={() => tracks.length > 0 && playPlaylist(tracks, 0)}
                        />
                      );
                    })}
                  </div>
                </section>
              )}

              {(category === 'all' || category === 'playlists') && matchedPlaylists.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-white">Playlists</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {matchedPlaylists.map((pl) => {
                      const tracks = pl.songIds
                        .map((id) => getSongById(id))
                        .filter((s): s is NonNullable<typeof s> => Boolean(s));
                      return (
                        <MediaCard
                          key={pl.id}
                          title={pl.name}
                          subtitle={`${pl.mood || 'Playlist'} · ${tracks.length} tracks`}
                          imageUrl={pl.coverUrl}
                          onPlay={() => playPlaylist(tracks, 0)}
                          onClick={() => navigate(`/playlist/${pl.id}`)}
                        />
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Search;
