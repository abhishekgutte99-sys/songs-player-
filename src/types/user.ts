export type ThemePreference = 'obsidian' | 'midnight' | 'violet';
export type AudioQualityPreference = 'standard' | 'high' | 'lossless';

export interface UserPreferences {
  theme: ThemePreference;
  volume: number;
  audioQuality: AudioQualityPreference;
  autoplay: boolean;
  crossfade: boolean;
}

export interface ListeningStats {
  totalListeningSeconds: number;
  totalPlays: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  bio: string;
  preferences: UserPreferences;
  stats: ListeningStats;
  isAdmin?: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  theme: 'obsidian',
  volume: 0.8,
  audioQuality: 'high',
  autoplay: true,
  crossfade: false,
};
