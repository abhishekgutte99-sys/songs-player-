export type MoodType =
  | 'Happy'
  | 'Sad'
  | 'Romantic'
  | 'Energetic'
  | 'Relaxed'
  | 'Focus'
  | 'Workout'
  | 'Late Night';

export type RepeatMode = 'off' | 'all' | 'one';

export interface Song {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  album: string;
  albumId: string;
  genre: string;
  moods: MoodType[];
  duration: number;
  coverUrl: string;
  audioUrl: string;
  releaseDate: string;
  description: string;
  lyricsAvailable: boolean;
  featured: boolean;
  trendingScore: number;
  accentColor: string;
  license: string;
  source?: 'builtin' | 'firestore';
}

export interface Artist {
  id: string;
  name: string;
  genre: string;
  bio: string;
  imageUrl: string;
  monthlyListeners: number;
  accentColor: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  genre: string;
  releaseDate: string;
  coverUrl: string;
  description: string;
  accentColor: string;
}

export interface GenreItem {
  id: string;
  name: string;
  tagline: string;
  accentColor: string;
}

export interface Playlist {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  coverUrl: string;
  songIds: string[];
  isPublic: boolean;
  isFeatured: boolean;
  mood: string;
  createdAt?: number;
  updatedAt?: number;
}

export interface LyricLine {
  time?: number;
  text: string;
}

export interface TrackLyrics {
  songId: string;
  available: boolean;
  synchronized: boolean;
  attribution: string;
  lines: LyricLine[];
}

export interface HistoryEntry {
  id: string;
  songId: string;
  artist: string;
  genre: string;
  durationListened: number;
  playedAt: number;
}
