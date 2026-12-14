import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  BUILTIN_ALBUMS,
  BUILTIN_ARTISTS,
  BUILTIN_FEATURED_PLAYLISTS,
  BUILTIN_GENRES,
  BUILTIN_SONGS,
} from '../data/catalog';
import type { Album, Artist, GenreItem, HistoryEntry, MoodType, Playlist, Song } from '../types/music';
import type { UserPreferences, UserProfile } from '../types/user';
import { DEFAULT_USER_PREFERENCES } from '../types/user';
import { BLUEPRINT_LIMITS, makeSafeDocId, sanitizeText, sanitizeUrl } from '../utils/validation';
import { db, handleFirestoreError, OperationType, storage } from './firebase';

function tsToMillis(ts: unknown): number {
  if (!ts) return Date.now();
  if (typeof ts === 'number') return ts;
  if (typeof (ts as Timestamp).toMillis === 'function') return (ts as Timestamp).toMillis();
  return Date.now();
}

// ============================================================================
// CATALOG READS (Merges Firestore admin-managed records with built-in demo catalog)
// ============================================================================
export async function fetchAllSongs(): Promise<Song[]> {
  try {
    const q = query(collection(db, 'songs'), where('duration', '>', 0), limit(100));
    const snap = await getDocs(q);
    const cloudSongs: Song[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        artist: String(data.artist || ''),
        artistId: String(data.artistId || ''),
        album: String(data.album || ''),
        albumId: String(data.albumId || ''),
        genre: String(data.genre || 'Pop'),
        moods: Array.isArray(data.moods) ? (data.moods as MoodType[]) : [],
        duration: Number(data.duration || 0),
        coverUrl: String(data.coverUrl || ''),
        audioUrl: String(data.audioUrl || ''),
        releaseDate: String(data.releaseDate || ''),
        description: String(data.description || ''),
        lyricsAvailable: Boolean(data.lyricsAvailable),
        featured: Boolean(data.featured),
        trendingScore: Number(data.trendingScore || 0),
        accentColor: String(data.accentColor || '#7C3AED'),
        license: String(data.license || 'Authorized Stream'),
        source: 'firestore',
      };
    });

    const map = new Map<string, Song>();
    BUILTIN_SONGS.forEach((s) => map.set(s.id, s));
    cloudSongs.forEach((s) => map.set(s.id, s));
    return Array.from(map.values());
  } catch (error) {
    console.warn('Falling back to built-in catalog songs:', error);
    return BUILTIN_SONGS;
  }
}

export async function fetchAllArtists(): Promise<Artist[]> {
  try {
    const q = query(collection(db, 'artists'), where('name', '>=', ''), limit(100));
    const snap = await getDocs(q);
    const cloudArtists: Artist[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        genre: String(data.genre || ''),
        bio: String(data.bio || ''),
        imageUrl: String(data.imageUrl || ''),
        monthlyListeners: Number(data.monthlyListeners || 0),
        accentColor: String(data.accentColor || '#7C3AED'),
      };
    });
    const map = new Map<string, Artist>();
    BUILTIN_ARTISTS.forEach((a) => map.set(a.id, a));
    cloudArtists.forEach((a) => map.set(a.id, a));
    return Array.from(map.values());
  } catch {
    return BUILTIN_ARTISTS;
  }
}

export async function fetchAllAlbums(): Promise<Album[]> {
  try {
    const q = query(collection(db, 'albums'), where('title', '>=', ''), limit(100));
    const snap = await getDocs(q);
    const cloudAlbums: Album[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        artist: String(data.artist || ''),
        artistId: String(data.artistId || ''),
        genre: String(data.genre || ''),
        releaseDate: String(data.releaseDate || ''),
        coverUrl: String(data.coverUrl || ''),
        description: String(data.description || ''),
        accentColor: String(data.accentColor || '#7C3AED'),
      };
    });
    const map = new Map<string, Album>();
    BUILTIN_ALBUMS.forEach((a) => map.set(a.id, a));
    cloudAlbums.forEach((a) => map.set(a.id, a));
    return Array.from(map.values());
  } catch {
    return BUILTIN_ALBUMS;
  }
}

export async function fetchAllGenres(): Promise<GenreItem[]> {
  try {
    const q = query(collection(db, 'genres'), where('name', '>=', ''), limit(50));
    const snap = await getDocs(q);
    const cloudGenres: GenreItem[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        tagline: String(data.tagline || ''),
        accentColor: String(data.accentColor || '#7C3AED'),
      };
    });
    const map = new Map<string, GenreItem>();
    BUILTIN_GENRES.forEach((g) => map.set(g.id, g));
    cloudGenres.forEach((g) => map.set(g.id, g));
    return Array.from(map.values());
  } catch {
    return BUILTIN_GENRES;
  }
}

export async function fetchFeaturedPlaylists(): Promise<Playlist[]> {
  try {
    const q = query(collection(db, 'playlists'), where('isFeatured', '==', true), limit(25));
    const snap = await getDocs(q);
    const cloudPlaylists: Playlist[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        name: String(data.name || ''),
        description: String(data.description || ''),
        coverUrl: String(data.coverUrl || ''),
        songIds: Array.isArray(data.songIds) ? data.songIds.map(String) : [],
        isPublic: Boolean(data.isPublic),
        isFeatured: Boolean(data.isFeatured),
        mood: String(data.mood || ''),
        createdAt: tsToMillis(data.createdAt),
        updatedAt: tsToMillis(data.updatedAt),
      };
    });
    const map = new Map<string, Playlist>();
    BUILTIN_FEATURED_PLAYLISTS.forEach((p) => map.set(p.id, p));
    cloudPlaylists.forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  } catch {
    return BUILTIN_FEATURED_PLAYLISTS;
  }
}

// ============================================================================
// USER PROFILE & PREFERENCES
// ============================================================================
export async function fetchOrCreateUserProfile(
  uid: string,
  defaults: { displayName: string; email: string; photoURL: string },
  emailVerified: boolean,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const refDoc = doc(db, 'users', uid);
    const snap = await getDoc(refDoc);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid,
        displayName: String(data.displayName || defaults.displayName),
        email: String(data.email || defaults.email),
        photoURL: String(data.photoURL || defaults.photoURL),
        bio: String(data.bio || ''),
        preferences: {
          ...DEFAULT_USER_PREFERENCES,
          ...(data.preferences || {}),
        },
        stats: {
          totalListeningSeconds: Number(data.stats?.totalListeningSeconds || 0),
          totalPlays: Number(data.stats?.totalPlays || 0),
        },
        createdAt: tsToMillis(data.createdAt),
        updatedAt: tsToMillis(data.updatedAt),
      };
    }

    const newProfile: UserProfile = {
      uid,
      displayName: sanitizeText(defaults.displayName || 'VYBE Listener', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) || 'VYBE Listener',
      email: sanitizeText(defaults.email || 'user@vybe.app', BLUEPRINT_LIMITS.EMAIL_MAX),
      photoURL: sanitizeUrl(defaults.photoURL || ''),
      bio: '',
      preferences: DEFAULT_USER_PREFERENCES,
      stats: { totalListeningSeconds: 0, totalPlays: 0 },
    };

    if (emailVerified) {
      await setDoc(refDoc, {
        ...newProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkAdminStatus(uid: string, email: string | null, emailVerified: boolean, bootstrappedEmail: string): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === bootstrappedEmail.toLowerCase()) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function updateUserProfileFields(
  uid: string,
  updates: { displayName: string; photoURL: string; bio: string },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: sanitizeText(updates.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) || 'VYBE Listener',
      photoURL: sanitizeUrl(updates.photoURL),
      bio: sanitizeText(updates.bio, BLUEPRINT_LIMITS.BIO_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPreferencesCloud(uid: string, preferences: UserPreferences): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferences: {
        theme: preferences.theme,
        volume: Math.max(0, Math.min(1, preferences.volume)),
        audioQuality: preferences.audioQuality,
        autoplay: Boolean(preferences.autoplay),
        crossfade: Boolean(preferences.crossfade),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserStatsCloud(
  uid: string,
  stats: { totalListeningSeconds: number; totalPlays: number },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      stats: {
        totalListeningSeconds: Math.max(0, Math.min(100_000_000, Math.round(stats.totalListeningSeconds))),
        totalPlays: Math.max(0, Math.min(10_000_000, Math.round(stats.totalPlays))),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// USER LIBRARY SUBCOLLECTIONS & PLAYLISTS
// ============================================================================
export async function fetchUserLibraryCloud(uid: string): Promise<{
  likedSongIds: string[];
  savedAlbumIds: string[];
  followedArtistIds: string[];
  playlists: Playlist[];
  history: HistoryEntry[];
}> {
  try {
    const [likesSnap, albumsSnap, artistsSnap, playlistsSnap, historySnap] = await Promise.all([
      getDocs(query(collection(db, `users/${uid}/likedSongs`), where('ownerId', '==', uid), limit(200))),
      getDocs(query(collection(db, `users/${uid}/savedAlbums`), where('ownerId', '==', uid), limit(100))),
      getDocs(query(collection(db, `users/${uid}/followedArtists`), where('ownerId', '==', uid), limit(100))),
      getDocs(query(collection(db, 'playlists'), where('ownerId', '==', uid), limit(50))),
      getDocs(
        query(
          collection(db, `users/${uid}/history`),
          where('ownerId', '==', uid),
          orderBy('playedAt', 'desc'),
          limit(50),
        ),
      ),
    ]);

    return {
      likedSongIds: likesSnap.docs.map((d) => String(d.data().songId || d.id)),
      savedAlbumIds: albumsSnap.docs.map((d) => String(d.data().albumId || d.id)),
      followedArtistIds: artistsSnap.docs.map((d) => String(d.data().artistId || d.id)),
      playlists: playlistsSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          name: String(data.name || ''),
          description: String(data.description || ''),
          coverUrl: String(data.coverUrl || ''),
          songIds: Array.isArray(data.songIds) ? data.songIds.map(String) : [],
          isPublic: Boolean(data.isPublic),
          isFeatured: Boolean(data.isFeatured),
          mood: String(data.mood || ''),
          createdAt: tsToMillis(data.createdAt),
          updatedAt: tsToMillis(data.updatedAt),
        };
      }),
      history: historySnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          songId: String(data.songId || ''),
          artist: String(data.artist || ''),
          genre: String(data.genre || ''),
          durationListened: Number(data.durationListened || 0),
          playedAt: tsToMillis(data.playedAt),
        };
      }),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}`);
  }
}

export async function toggleLikeCloud(uid: string, songId: string, shouldLike: boolean): Promise<void> {
  const path = `users/${uid}/likedSongs/${songId}`;
  try {
    const refDoc = doc(db, 'users', uid, 'likedSongs', songId);
    if (shouldLike) {
      await setDoc(refDoc, { songId, ownerId: uid, likedAt: serverTimestamp() });
    } else {
      await deleteDoc(refDoc);
    }
  } catch (error) {
    handleFirestoreError(error, shouldLike ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function toggleSavedAlbumCloud(uid: string, albumId: string, shouldSave: boolean): Promise<void> {
  const path = `users/${uid}/savedAlbums/${albumId}`;
  try {
    const refDoc = doc(db, 'users', uid, 'savedAlbums', albumId);
    if (shouldSave) {
      await setDoc(refDoc, { albumId, ownerId: uid, savedAt: serverTimestamp() });
    } else {
      await deleteDoc(refDoc);
    }
  } catch (error) {
    handleFirestoreError(error, shouldSave ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function toggleFollowArtistCloud(uid: string, artistId: string, shouldFollow: boolean): Promise<void> {
  const path = `users/${uid}/followedArtists/${artistId}`;
  try {
    const refDoc = doc(db, 'users', uid, 'followedArtists', artistId);
    if (shouldFollow) {
      await setDoc(refDoc, { artistId, ownerId: uid, followedAt: serverTimestamp() });
    } else {
      await deleteDoc(refDoc);
    }
  } catch (error) {
    handleFirestoreError(error, shouldFollow ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function recordHistoryEntryCloud(
  uid: string,
  entry: { songId: string; artist: string; genre: string; durationListened: number },
): Promise<string> {
  const entryId = makeSafeDocId('hist');
  const path = `users/${uid}/history/${entryId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'history', entryId), {
      songId: entry.songId,
      artist: sanitizeText(entry.artist, BLUEPRINT_LIMITS.ARTIST_NAME_MAX) || 'Unknown',
      genre: sanitizeText(entry.genre, BLUEPRINT_LIMITS.GENRE_MAX) || 'Music',
      ownerId: uid,
      durationListened: Math.max(0, Math.min(7200, Math.round(entry.durationListened))),
      playedAt: serverTimestamp(),
    });
    return entryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createPlaylistCloud(
  uid: string,
  input: {
    name: string;
    description: string;
    coverUrl: string;
    songIds: string[];
    isPublic: boolean;
    isFeatured?: boolean;
    mood?: string;
  },
): Promise<Playlist> {
  const id = makeSafeDocId('pl', input.name);
  const path = `playlists/${id}`;
  const clean: Playlist = {
    id,
    ownerId: uid,
    name: sanitizeText(input.name, BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX) || 'Untitled Playlist',
    description: sanitizeText(input.description, BLUEPRINT_LIMITS.PLAYLIST_DESC_MAX),
    coverUrl: sanitizeUrl(input.coverUrl),
    songIds: input.songIds.slice(0, BLUEPRINT_LIMITS.PLAYLIST_SONGS_MAX),
    isPublic: Boolean(input.isPublic),
    isFeatured: Boolean(input.isFeatured),
    mood: sanitizeText(input.mood || '', BLUEPRINT_LIMITS.MOOD_MAX),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  try {
    await setDoc(doc(db, 'playlists', id), {
      ownerId: clean.ownerId,
      name: clean.name,
      description: clean.description,
      coverUrl: clean.coverUrl,
      songIds: clean.songIds,
      isPublic: clean.isPublic,
      isFeatured: clean.isFeatured,
      mood: clean.mood,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlaylistCloud(
  playlistId: string,
  updates: {
    name: string;
    description: string;
    coverUrl: string;
    songIds: string[];
    isPublic: boolean;
    mood: string;
  },
): Promise<void> {
  const path = `playlists/${playlistId}`;
  try {
    await updateDoc(doc(db, 'playlists', playlistId), {
      name: sanitizeText(updates.name, BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX) || 'Untitled Playlist',
      description: sanitizeText(updates.description, BLUEPRINT_LIMITS.PLAYLIST_DESC_MAX),
      coverUrl: sanitizeUrl(updates.coverUrl),
      songIds: updates.songIds.slice(0, BLUEPRINT_LIMITS.PLAYLIST_SONGS_MAX),
      isPublic: Boolean(updates.isPublic),
      mood: sanitizeText(updates.mood, BLUEPRINT_LIMITS.MOOD_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePlaylistCloud(playlistId: string): Promise<void> {
  const path = `playlists/${playlistId}`;
  try {
    await deleteDoc(doc(db, 'playlists', playlistId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// ADMIN CATALOG MANAGEMENT & STORAGE UPLOADS
// ============================================================================
export async function uploadMediaFile(folder: 'covers' | 'audio', file: File): Promise<string> {
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `vybe/${folder}/${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

export async function upsertSongAdmin(song: Omit<Song, 'source'>, isNew: boolean): Promise<Song> {
  const id = isNew ? makeSafeDocId('song', song.title) : song.id;
  const path = `songs/${id}`;
  const payload = {
    id,
    title: sanitizeText(song.title, BLUEPRINT_LIMITS.SONG_TITLE_MAX),
    artist: sanitizeText(song.artist, BLUEPRINT_LIMITS.ARTIST_NAME_MAX),
    artistId: song.artistId || makeSafeDocId('artist', song.artist),
    album: sanitizeText(song.album, BLUEPRINT_LIMITS.ALBUM_TITLE_MAX),
    albumId: song.albumId || makeSafeDocId('album', song.album),
    genre: sanitizeText(song.genre, BLUEPRINT_LIMITS.GENRE_MAX),
    moods: song.moods.slice(0, BLUEPRINT_LIMITS.MOODS_ARRAY_MAX),
    duration: Math.max(1, Math.min(7200, Math.round(song.duration))),
    coverUrl: sanitizeUrl(song.coverUrl),
    audioUrl: sanitizeUrl(song.audioUrl),
    releaseDate: sanitizeText(song.releaseDate, BLUEPRINT_LIMITS.RELEASE_DATE_MAX),
    description: sanitizeText(song.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
    lyricsAvailable: Boolean(song.lyricsAvailable),
    featured: Boolean(song.featured),
    trendingScore: Math.max(0, Math.min(1_000_000, Math.round(song.trendingScore))),
    accentColor: sanitizeText(song.accentColor || '#7C3AED', BLUEPRINT_LIMITS.ACCENT_COLOR_MAX),
    license: sanitizeText(song.license || 'Authorized Admin Upload', BLUEPRINT_LIMITS.LICENSE_MAX),
  };

  try {
    const docRef = doc(db, 'songs', id);
    if (isNew) {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = await getDoc(docRef);
      if (existing.exists()) {
        await updateDoc(docRef, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return { ...payload, moods: payload.moods as MoodType[], source: 'firestore' };
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSongAdmin(songId: string): Promise<void> {
  const path = `songs/${songId}`;
  try {
    await deleteDoc(doc(db, 'songs', songId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertArtistAdmin(artist: Artist, isNew: boolean): Promise<Artist> {
  const id = isNew ? makeSafeDocId('artist', artist.name) : artist.id;
  const path = `artists/${id}`;
  const payload = {
    id,
    name: sanitizeText(artist.name, BLUEPRINT_LIMITS.ARTIST_NAME_MAX),
    genre: sanitizeText(artist.genre, BLUEPRINT_LIMITS.GENRE_MAX),
    bio: sanitizeText(artist.bio, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
    imageUrl: sanitizeUrl(artist.imageUrl),
    monthlyListeners: Math.max(0, Math.min(1_000_000_000, Math.round(artist.monthlyListeners))),
    accentColor: sanitizeText(artist.accentColor || '#7C3AED', BLUEPRINT_LIMITS.ACCENT_COLOR_MAX),
  };
  try {
    const docRef = doc(db, 'artists', id);
    const exists = !isNew && (await getDoc(docRef)).exists();
    if (exists) {
      await updateDoc(docRef, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteArtistAdmin(artistId: string): Promise<void> {
  const path = `artists/${artistId}`;
  try {
    await deleteDoc(doc(db, 'artists', artistId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertAlbumAdmin(album: Album, isNew: boolean): Promise<Album> {
  const id = isNew ? makeSafeDocId('album', album.title) : album.id;
  const path = `albums/${id}`;
  const payload = {
    id,
    title: sanitizeText(album.title, BLUEPRINT_LIMITS.ALBUM_TITLE_MAX),
    artist: sanitizeText(album.artist, BLUEPRINT_LIMITS.ARTIST_NAME_MAX),
    artistId: album.artistId || makeSafeDocId('artist', album.artist),
    genre: sanitizeText(album.genre, BLUEPRINT_LIMITS.GENRE_MAX),
    releaseDate: sanitizeText(album.releaseDate, BLUEPRINT_LIMITS.RELEASE_DATE_MAX),
    coverUrl: sanitizeUrl(album.coverUrl),
    description: sanitizeText(album.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
    accentColor: sanitizeText(album.accentColor || '#7C3AED', BLUEPRINT_LIMITS.ACCENT_COLOR_MAX),
  };
  try {
    const docRef = doc(db, 'albums', id);
    const exists = !isNew && (await getDoc(docRef)).exists();
    if (exists) {
      await updateDoc(docRef, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteAlbumAdmin(albumId: string): Promise<void> {
  const path = `albums/${albumId}`;
  try {
    await deleteDoc(doc(db, 'albums', albumId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertGenreAdmin(genre: GenreItem, isNew: boolean): Promise<GenreItem> {
  const id = isNew ? makeSafeDocId('genre', genre.name) : genre.id;
  const path = `genres/${id}`;
  const payload = {
    id,
    name: sanitizeText(genre.name, BLUEPRINT_LIMITS.GENRE_MAX),
    tagline: sanitizeText(genre.tagline, 160),
    accentColor: sanitizeText(genre.accentColor || '#7C3AED', BLUEPRINT_LIMITS.ACCENT_COLOR_MAX),
  };
  try {
    const docRef = doc(db, 'genres', id);
    const exists = !isNew && (await getDoc(docRef)).exists();
    if (exists) {
      await updateDoc(docRef, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteGenreAdmin(genreId: string): Promise<void> {
  const path = `genres/${genreId}`;
  try {
    await deleteDoc(doc(db, 'genres', genreId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        displayName: String(data.displayName || ''),
        email: String(data.email || ''),
        photoURL: String(data.photoURL || ''),
        bio: String(data.bio || ''),
        preferences: { ...DEFAULT_USER_PREFERENCES, ...(data.preferences || {}) },
        stats: {
          totalListeningSeconds: Number(data.stats?.totalListeningSeconds || 0),
          totalPlays: Number(data.stats?.totalPlays || 0),
        },
        createdAt: tsToMillis(data.createdAt),
        updatedAt: tsToMillis(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}
