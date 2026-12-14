import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BUILTIN_ALBUMS,
  BUILTIN_ARTISTS,
  BUILTIN_FEATURED_PLAYLISTS,
  BUILTIN_GENRES,
  BUILTIN_SONGS,
} from '../data/catalog';
import {
  createPlaylistCloud,
  deletePlaylistCloud,
  fetchAllAlbums,
  fetchAllArtists,
  fetchAllGenres,
  fetchAllSongs,
  fetchFeaturedPlaylists,
  fetchUserLibraryCloud,
  recordHistoryEntryCloud,
  toggleFollowArtistCloud,
  toggleLikeCloud,
  toggleSavedAlbumCloud,
  updatePlaylistCloud,
} from '../services/musicService';
import type { Album, Artist, GenreItem, HistoryEntry, Playlist, Song } from '../types/music';
import { BLUEPRINT_LIMITS, makeSafeDocId, sanitizeText, sanitizeUrl } from '../utils/validation';
import { useAuth } from './AuthContext';

const LOCAL_LIBRARY_KEY = 'vybe_guest_library_v1';
const RECENT_SEARCHES_KEY = 'vybe_recent_searches_v1';

interface LocalLibrarySnapshot {
  likedSongIds: string[];
  savedAlbumIds: string[];
  followedArtistIds: string[];
  userPlaylists: Playlist[];
  history: HistoryEntry[];
}

function loadLocalLibrary(): LocalLibrarySnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_LIBRARY_KEY);
    if (!raw) {
      return {
        likedSongIds: ['vybe-midnight-echoes', 'vybe-monsoon-raga'],
        savedAlbumIds: ['album-after-midnight'],
        followedArtistIds: ['artist-arjun-mehta', 'artist-elena-vance'],
        userPlaylists: [],
        history: [],
      };
    }
    return JSON.parse(raw) as LocalLibrarySnapshot;
  } catch {
    return {
      likedSongIds: [],
      savedAlbumIds: [],
      followedArtistIds: [],
      userPlaylists: [],
      history: [],
    };
  }
}

function saveLocalLibrary(snap: LocalLibrarySnapshot): void {
  try {
    localStorage.setItem(LOCAL_LIBRARY_KEY, JSON.stringify(snap));
  } catch {
    // Ignore storage quota errors
  }
}

function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

interface LibraryContextValue {
  songs: Song[];
  artists: Artist[];
  albums: Album[];
  genres: GenreItem[];
  featuredPlaylists: Playlist[];
  userPlaylists: Playlist[];
  allPlaylists: Playlist[];
  likedSongIds: string[];
  savedAlbumIds: string[];
  followedArtistIds: string[];
  history: HistoryEntry[];
  recentSearches: string[];
  catalogLoading: boolean;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  refreshCatalog: () => Promise<void>;
  isLiked: (songId: string) => boolean;
  isAlbumSaved: (albumId: string) => boolean;
  isArtistFollowed: (artistId: string) => boolean;
  toggleLikeSong: (songId: string) => Promise<void>;
  toggleSaveAlbum: (albumId: string) => Promise<void>;
  toggleFollowArtist: (artistId: string) => Promise<void>;
  createPlaylist: (input: {
    name: string;
    description?: string;
    coverUrl?: string;
    songIds?: string[];
    isPublic?: boolean;
    isFeatured?: boolean;
    mood?: string;
  }) => Promise<Playlist>;
  updatePlaylist: (
    playlistId: string,
    updates: Partial<Pick<Playlist, 'name' | 'description' | 'coverUrl' | 'songIds' | 'isPublic' | 'mood'>>,
  ) => Promise<void>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addSongToPlaylist: (playlistId: string, songId: string) => Promise<void>;
  removeSongFromPlaylist: (playlistId: string, songId: string) => Promise<void>;
  reorderPlaylistSongs: (playlistId: string, fromIndex: number, toIndex: number) => Promise<void>;
  recordPlay: (song: Song, durationListened?: number) => void;
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
  getSongById: (songId: string) => Song | undefined;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady, isEmailVerified, recordListeningStats } = useAuth();
  const [songs, setSongs] = useState<Song[]>(BUILTIN_SONGS);
  const [artists, setArtists] = useState<Artist[]>(BUILTIN_ARTISTS);
  const [albums, setAlbums] = useState<Album[]>(BUILTIN_ALBUMS);
  const [genres, setGenres] = useState<GenreItem[]>(BUILTIN_GENRES);
  const [featuredPlaylists, setFeaturedPlaylists] = useState<Playlist[]>(BUILTIN_FEATURED_PLAYLISTS);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const initialLocal = useMemo(() => loadLocalLibrary(), []);
  const [likedSongIds, setLikedSongIds] = useState<string[]>(initialLocal.likedSongIds);
  const [savedAlbumIds, setSavedAlbumIds] = useState<string[]>(initialLocal.savedAlbumIds);
  const [followedArtistIds, setFollowedArtistIds] = useState<string[]>(initialLocal.followedArtistIds);
  const [userPlaylists, setUserPlaylists] = useState<Playlist[]>(initialLocal.userPlaylists);
  const [history, setHistory] = useState<HistoryEntry[]>(initialLocal.history);
  const [recentSearches, setRecentSearches] = useState<string[]>(loadRecentSearches);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [loadedSongs, loadedArtists, loadedAlbums, loadedGenres, loadedFeatured] = await Promise.all([
        fetchAllSongs(),
        fetchAllArtists(),
        fetchAllAlbums(),
        fetchAllGenres(),
        fetchFeaturedPlaylists(),
      ]);
      setSongs(loadedSongs);
      setArtists(loadedArtists);
      setAlbums(loadedAlbums);
      setGenres(loadedGenres);
      setFeaturedPlaylists(loadedFeatured);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Load user-specific library from Firestore when authenticated, otherwise localStorage
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      const local = loadLocalLibrary();
      setLikedSongIds(local.likedSongIds);
      setSavedAlbumIds(local.savedAlbumIds);
      setFollowedArtistIds(local.followedArtistIds);
      setUserPlaylists(local.userPlaylists);
      setHistory(local.history);
      return;
    }

    let cancelled = false;
    void fetchUserLibraryCloud(user.uid)
      .then((cloud) => {
        if (cancelled) return;
        setLikedSongIds(cloud.likedSongIds);
        setSavedAlbumIds(cloud.savedAlbumIds);
        setFollowedArtistIds(cloud.followedArtistIds);
        setUserPlaylists(cloud.playlists);
        setHistory(cloud.history);
      })
      .catch((err) => {
        console.warn('Could not sync cloud library, keeping local state:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Persist guest library whenever it changes
  useEffect(() => {
    if (!user) {
      saveLocalLibrary({
        likedSongIds,
        savedAlbumIds,
        followedArtistIds,
        userPlaylists,
        history,
      });
    }
  }, [user, likedSongIds, savedAlbumIds, followedArtistIds, userPlaylists, history]);

  const songMap = useMemo(() => new Map(songs.map((s) => [s.id, s])), [songs]);
  const getSongById = useCallback((songId: string) => songMap.get(songId), [songMap]);

  const isLiked = useCallback((songId: string) => likedSongIds.includes(songId), [likedSongIds]);
  const isAlbumSaved = useCallback((albumId: string) => savedAlbumIds.includes(albumId), [savedAlbumIds]);
  const isArtistFollowed = useCallback(
    (artistId: string) => followedArtistIds.includes(artistId),
    [followedArtistIds],
  );

  const toggleLikeSong = useCallback(
    async (songId: string) => {
      const currentlyLiked = likedSongIds.includes(songId);
      const next = currentlyLiked
        ? likedSongIds.filter((id) => id !== songId)
        : [songId, ...likedSongIds];
      setLikedSongIds(next);
      showToast(currentlyLiked ? 'Removed from Liked Songs' : 'Added to Liked Songs');

      if (user && isEmailVerified) {
        try {
          await toggleLikeCloud(user.uid, songId, !currentlyLiked);
        } catch {
          showToast('Saved locally — verify email or check connection to sync.');
        }
      }
    },
    [likedSongIds, user, isEmailVerified, showToast],
  );

  const toggleSaveAlbum = useCallback(
    async (albumId: string) => {
      const currentlySaved = savedAlbumIds.includes(albumId);
      const next = currentlySaved
        ? savedAlbumIds.filter((id) => id !== albumId)
        : [albumId, ...savedAlbumIds];
      setSavedAlbumIds(next);
      showToast(currentlySaved ? 'Removed album from Library' : 'Saved album to Library');

      if (user && isEmailVerified) {
        try {
          await toggleSavedAlbumCloud(user.uid, albumId, !currentlySaved);
        } catch {
          // Keep optimistic local state
        }
      }
    },
    [savedAlbumIds, user, isEmailVerified, showToast],
  );

  const toggleFollowArtist = useCallback(
    async (artistId: string) => {
      const currentlyFollowed = followedArtistIds.includes(artistId);
      const next = currentlyFollowed
        ? followedArtistIds.filter((id) => id !== artistId)
        : [artistId, ...followedArtistIds];
      setFollowedArtistIds(next);
      showToast(currentlyFollowed ? 'Unfollowed artist' : 'Following artist');

      if (user && isEmailVerified) {
        try {
          await toggleFollowArtistCloud(user.uid, artistId, !currentlyFollowed);
        } catch {
          // Keep optimistic local state
        }
      }
    },
    [followedArtistIds, user, isEmailVerified, showToast],
  );

  const createPlaylist = useCallback(
    async (input: {
      name: string;
      description?: string;
      coverUrl?: string;
      songIds?: string[];
      isPublic?: boolean;
      isFeatured?: boolean;
      mood?: string;
    }): Promise<Playlist> => {
      const cleanName = sanitizeText(input.name, BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX) || 'My VYBE Playlist';
      const cleanDesc = sanitizeText(input.description || '', BLUEPRINT_LIMITS.PLAYLIST_DESC_MAX);
      const cleanCover = sanitizeUrl(input.coverUrl || '');
      const cleanSongs = (input.songIds || []).slice(0, BLUEPRINT_LIMITS.PLAYLIST_SONGS_MAX);

      if (user && isEmailVerified) {
        const created = await createPlaylistCloud(user.uid, {
          name: cleanName,
          description: cleanDesc,
          coverUrl: cleanCover,
          songIds: cleanSongs,
          isPublic: input.isPublic ?? true,
          isFeatured: input.isFeatured ?? false,
          mood: input.mood || '',
        });
        if (created.isFeatured) {
          setFeaturedPlaylists((prev) => [created, ...prev]);
        } else {
          setUserPlaylists((prev) => [created, ...prev]);
        }
        showToast(`Created playlist "${created.name}"`);
        return created;
      }

      const localPlaylist: Playlist = {
        id: makeSafeDocId('pl', cleanName),
        ownerId: user?.uid || 'guest',
        name: cleanName,
        description: cleanDesc,
        coverUrl: cleanCover,
        songIds: cleanSongs,
        isPublic: input.isPublic ?? false,
        isFeatured: false,
        mood: sanitizeText(input.mood || '', BLUEPRINT_LIMITS.MOOD_MAX),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setUserPlaylists((prev) => [localPlaylist, ...prev]);
      showToast(`Created playlist "${localPlaylist.name}"`);
      return localPlaylist;
    },
    [user, isEmailVerified, showToast],
  );

  const updatePlaylist = useCallback(
    async (
      playlistId: string,
      updates: Partial<Pick<Playlist, 'name' | 'description' | 'coverUrl' | 'songIds' | 'isPublic' | 'mood'>>,
    ) => {
      const target =
        userPlaylists.find((p) => p.id === playlistId) ||
        featuredPlaylists.find((p) => p.id === playlistId);
      if (!target) return;

      const merged: Playlist = {
        ...target,
        ...updates,
        name: sanitizeText(updates.name ?? target.name, BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX) || target.name,
        description: sanitizeText(updates.description ?? target.description, BLUEPRINT_LIMITS.PLAYLIST_DESC_MAX),
        coverUrl: sanitizeUrl(updates.coverUrl ?? target.coverUrl),
        songIds: (updates.songIds ?? target.songIds).slice(0, BLUEPRINT_LIMITS.PLAYLIST_SONGS_MAX),
        mood: sanitizeText(updates.mood ?? target.mood, BLUEPRINT_LIMITS.MOOD_MAX),
        updatedAt: Date.now(),
      };

      setUserPlaylists((prev) => prev.map((p) => (p.id === playlistId ? merged : p)));
      setFeaturedPlaylists((prev) => prev.map((p) => (p.id === playlistId ? merged : p)));

      if (user && isEmailVerified && target.ownerId !== 'vybe-editorial') {
        await updatePlaylistCloud(playlistId, {
          name: merged.name,
          description: merged.description,
          coverUrl: merged.coverUrl,
          songIds: merged.songIds,
          isPublic: merged.isPublic,
          mood: merged.mood,
        });
      }
    },
    [userPlaylists, featuredPlaylists, user, isEmailVerified],
  );

  const deletePlaylist = useCallback(
    async (playlistId: string) => {
      setUserPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      setFeaturedPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      showToast('Playlist deleted');

      if (user && isEmailVerified) {
        try {
          await deletePlaylistCloud(playlistId);
        } catch {
          // Local playlist or already removed
        }
      }
    },
    [user, isEmailVerified, showToast],
  );

  const addSongToPlaylist = useCallback(
    async (playlistId: string, songId: string) => {
      const target = userPlaylists.find((p) => p.id === playlistId);
      if (!target) return;
      if (target.songIds.includes(songId)) {
        showToast(`Already in "${target.name}"`);
        return;
      }
      if (target.songIds.length >= BLUEPRINT_LIMITS.PLAYLIST_SONGS_MAX) {
        showToast('Playlist limit reached (100 tracks)');
        return;
      }
      await updatePlaylist(playlistId, { songIds: [...target.songIds, songId] });
      showToast(`Added to "${target.name}"`);
    },
    [userPlaylists, updatePlaylist, showToast],
  );

  const removeSongFromPlaylist = useCallback(
    async (playlistId: string, songId: string) => {
      const target = userPlaylists.find((p) => p.id === playlistId);
      if (!target) return;
      await updatePlaylist(playlistId, {
        songIds: target.songIds.filter((id) => id !== songId),
      });
      showToast(`Removed from "${target.name}"`);
    },
    [userPlaylists, updatePlaylist, showToast],
  );

  const reorderPlaylistSongs = useCallback(
    async (playlistId: string, fromIndex: number, toIndex: number) => {
      const target = userPlaylists.find((p) => p.id === playlistId);
      if (!target) return;
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= target.songIds.length ||
        toIndex >= target.songIds.length ||
        fromIndex === toIndex
      ) {
        return;
      }
      const next = [...target.songIds];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      await updatePlaylist(playlistId, { songIds: next });
    },
    [userPlaylists, updatePlaylist],
  );

  const recordPlay = useCallback(
    (song: Song, durationListened?: number) => {
      const listened = durationListened ?? Math.max(15, Math.round(song.duration * 0.75));
      const newEntry: HistoryEntry = {
        id: makeSafeDocId('hist'),
        songId: song.id,
        artist: song.artist,
        genre: song.genre,
        durationListened: listened,
        playedAt: Date.now(),
      };
      setHistory((prev) => [newEntry, ...prev].slice(0, 60));
      recordListeningStats(listened);

      if (user && isEmailVerified) {
        void recordHistoryEntryCloud(user.uid, {
          songId: song.id,
          artist: song.artist,
          genre: song.genre,
          durationListened: listened,
        }).catch(() => {});
      }
    },
    [user, isEmailVerified, recordListeningStats],
  );

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim().slice(0, 60);
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const allPlaylists = useMemo(() => {
    const map = new Map<string, Playlist>();
    featuredPlaylists.forEach((p) => map.set(p.id, p));
    userPlaylists.forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  }, [featuredPlaylists, userPlaylists]);

  return (
    <LibraryContext.Provider
      value={{
        songs,
        artists,
        albums,
        genres,
        featuredPlaylists,
        userPlaylists,
        allPlaylists,
        likedSongIds,
        savedAlbumIds,
        followedArtistIds,
        history,
        recentSearches,
        catalogLoading,
        toastMessage,
        showToast,
        refreshCatalog,
        isLiked,
        isAlbumSaved,
        isArtistFollowed,
        toggleLikeSong,
        toggleSaveAlbum,
        toggleFollowArtist,
        createPlaylist,
        updatePlaylist,
        deletePlaylist,
        addSongToPlaylist,
        removeSongFromPlaylist,
        reorderPlaylistSongs,
        recordPlay,
        addRecentSearch,
        clearRecentSearches,
        getSongById,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used inside LibraryProvider');
  return ctx;
}
