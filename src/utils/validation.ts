// Validation constants synced verbatim with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 80,
  EMAIL_MAX: 160,
  URL_MAX: 500,
  BIO_MAX: 240,
  PLAYLIST_NAME_MAX: 100,
  PLAYLIST_DESC_MAX: 300,
  PLAYLIST_SONGS_MAX: 100,
  MOOD_MAX: 40,
  SONG_TITLE_MAX: 140,
  ARTIST_NAME_MAX: 120,
  ALBUM_TITLE_MAX: 140,
  GENRE_MAX: 60,
  DESCRIPTION_MAX: 400,
  RELEASE_DATE_MAX: 30,
  ACCENT_COLOR_MAX: 20,
  LICENSE_MAX: 160,
  MOODS_ARRAY_MAX: 5,
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function sanitizeUrl(value: string, maxLength: number = BLUEPRINT_LIMITS.URL_MAX): string {
  const trimmed = value.trim().slice(0, maxLength);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  return '';
}

export function makeSafeDocId(prefix: string, raw?: string): string {
  const slug = (raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 8);
  const combined = slug ? `${prefix}-${slug}-${rand}` : `${prefix}-${Date.now()}-${rand}`;
  return combined.slice(0, BLUEPRINT_LIMITS.ID_MAX);
}

export function isValidBlueprintId(id: string): boolean {
  return id.length >= 1 && id.length <= BLUEPRINT_LIMITS.ID_MAX && BLUEPRINT_LIMITS.ID_PATTERN.test(id);
}
