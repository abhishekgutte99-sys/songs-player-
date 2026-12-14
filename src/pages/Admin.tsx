import React, { useEffect, useState } from 'react';
import {
  Disc3,
  Edit3,
  ListMusic,
  Lock,
  Music,
  Plus,
  ShieldCheck,
  Tags,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArtworkImage } from '../components/common/ArtworkImage';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { ARTWORK, MOODS } from '../data/catalog';
import {
  deleteAlbumAdmin,
  deleteArtistAdmin,
  deleteGenreAdmin,
  deleteSongAdmin,
  fetchAllUsersAdmin,
  uploadMediaFile,
  upsertAlbumAdmin,
  upsertArtistAdmin,
  upsertGenreAdmin,
  upsertSongAdmin,
} from '../services/musicService';
import type { Album, Artist, GenreItem, MoodType, Song } from '../types/music';
import type { UserProfile } from '../types/user';
import { formatTime } from '../utils/formatTime';

type AdminTab = 'songs' | 'artists' | 'albums' | 'genres' | 'playlists' | 'users';

const EMPTY_SONG_FORM: Omit<Song, 'source'> = {
  id: '',
  title: '',
  artist: '',
  artistId: '',
  album: '',
  albumId: '',
  genre: 'Pop',
  moods: ['Late Night'],
  duration: 35,
  coverUrl: ARTWORK.midnightEchoes,
  audioUrl: '/audio/midnight-echoes.wav',
  releaseDate: new Date().toISOString().slice(0, 10),
  description: '',
  lyricsAvailable: false,
  featured: false,
  trendingScore: 800,
  accentColor: '#7C3AED',
  license: 'Authorized Studio Upload',
};

const Admin: React.FC = () => {
  const { user, authReady, isAdmin } = useAuth();
  const {
    songs,
    artists,
    albums,
    genres,
    featuredPlaylists,
    refreshCatalog,
    createPlaylist,
    deletePlaylist,
    showToast,
  } = useLibrary();

  const [tab, setTab] = useState<AdminTab>('songs');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  // Song form state
  const [songForm, setSongForm] = useState<Omit<Song, 'source'>>(EMPTY_SONG_FORM);
  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [uploadingField, setUploadingField] = useState<'cover' | 'audio' | null>(null);
  const [saving, setSaving] = useState(false);

  // Artist / Album / Genre / Featured Playlist forms
  const [artistForm, setArtistForm] = useState<Artist>({
    id: '',
    name: '',
    genre: 'Pop',
    bio: '',
    imageUrl: ARTWORK.velvetHorizon,
    monthlyListeners: 100000,
    accentColor: '#7C3AED',
  });
  const [albumForm, setAlbumForm] = useState<Album>({
    id: '',
    title: '',
    artist: '',
    artistId: '',
    genre: 'Pop',
    releaseDate: new Date().toISOString().slice(0, 10),
    coverUrl: ARTWORK.kineticPulse,
    description: '',
    accentColor: '#7C3AED',
  });
  const [genreForm, setGenreForm] = useState<GenreItem>({
    id: '',
    name: '',
    tagline: '',
    accentColor: '#7C3AED',
  });
  const [featuredPlForm, setFeaturedPlForm] = useState({
    name: '',
    description: '',
    coverUrl: ARTWORK.monsoonRaga,
    mood: 'Late Night',
  });

  useEffect(() => {
    if (!isAdmin || tab !== 'users') return;
    setUsersLoading(true);
    void fetchAllUsersAdmin()
      .then(setUsers)
      .catch(() => setUsers([]))
      .finally(() => setUsersLoading(false));
  }, [isAdmin, tab]);

  if (!authReady) {
    return (
      <div className="p-10 text-center text-sm text-[#9893AC]">Verifying administrator permissions...</div>
    );
  }

  // Strict RBAC guard (enforced in Firestore rules as well)
  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-5 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white">Administrator Access Required</h1>
        <p className="text-sm text-[#9893AC] leading-relaxed">
          This management console is restricted to verified administrators authorized in Firestore security rules.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-white text-sm font-medium"
          >
            Return Home
          </Link>
          {!user && (
            <Link
              to="/login"
              className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    );
  }

  const handleFileUpload = async (field: 'cover' | 'audio', file: File) => {
    setUploadingField(field);
    try {
      const url = await uploadMediaFile(field === 'cover' ? 'covers' : 'audio', file);
      setSongForm((prev) => ({
        ...prev,
        [field === 'cover' ? 'coverUrl' : 'audioUrl']: url,
      }));
      showToast(field === 'cover' ? 'Cover artwork uploaded' : 'Audio file uploaded');
    } catch (err) {
      showToast(
        err instanceof Error
          ? `Upload requires Firebase Storage bucket enabled: ${err.message}`
          : 'Storage upload failed — you can also paste a direct HTTPS or /audio URL.',
      );
    } finally {
      setUploadingField(null);
    }
  };

  const handleSongSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songForm.title.trim() || !songForm.artist.trim()) return;
    setSaving(true);
    try {
      await upsertSongAdmin(songForm, !editingSongId);
      await refreshCatalog();
      setSongForm(EMPTY_SONG_FORM);
      setEditingSongId(null);
      showToast(editingSongId ? 'Track updated in Firestore' : 'Track published to Firestore');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save track');
    } finally {
      setSaving(false);
    }
  };

  const toggleSongMood = (mood: MoodType) => {
    setSongForm((prev) => {
      const has = prev.moods.includes(mood);
      const next = has ? prev.moods.filter((m) => m !== mood) : [...prev.moods, mood].slice(0, 5);
      return { ...prev, moods: next };
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pt-6 md:pt-8 space-y-8 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Verified Administrator Console
          </p>
          <h1 className="font-display text-3xl font-bold text-white mt-1">Platform Management</h1>
        </div>
      </div>

      {/* Platform KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Songs', value: songs.length },
          { label: 'Artists', value: artists.length },
          { label: 'Albums', value: albums.length },
          { label: 'Genres', value: genres.length },
          { label: 'Featured Lists', value: featuredPlaylists.length },
          { label: 'Cloud Songs', value: songs.filter((s) => s.source === 'firestore').length },
        ].map((stat) => (
          <div key={stat.label} className="p-4 rounded-2xl bg-[#12101A] border border-white/[0.06]">
            <p className="text-xs text-[#9893AC]">{stat.label}</p>
            <p className="font-display text-2xl font-bold text-white mt-1 tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Management Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'songs', label: 'Songs', icon: Music },
            { id: 'artists', label: 'Artists', icon: Users },
            { id: 'albums', label: 'Albums', icon: Disc3 },
            { id: 'genres', label: 'Genres', icon: Tags },
            { id: 'playlists', label: 'Featured Playlists', icon: ListMusic },
            { id: 'users', label: 'Users', icon: ShieldCheck },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#14111E] text-[#B7B2C8] hover:text-white hover:bg-white/8'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* SONGS TAB */}
      {tab === 'songs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => void handleSongSubmit(e)}
            className="lg:col-span-5 rounded-2xl bg-[#12101A] border border-white/[0.06] p-5 space-y-3.5 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                {editingSongId ? 'Edit Song' : 'Add Authorized Track'}
              </h2>
              {editingSongId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSongId(null);
                    setSongForm(EMPTY_SONG_FORM);
                  }}
                  className="text-xs text-violet-300 hover:text-white"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Song title"
                value={songForm.title}
                onChange={(e) => setSongForm({ ...songForm, title: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Artist name"
                value={songForm.artist}
                onChange={(e) => setSongForm({ ...songForm, artist: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Album title"
                value={songForm.album}
                onChange={(e) => setSongForm({ ...songForm, album: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
              />
              <select
                value={songForm.genre}
                onChange={(e) => setSongForm({ ...songForm, genre: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
              >
                {genres.map((g) => (
                  <option key={g.id} value={g.name}>
                    {g.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={7200}
                required
                placeholder="Duration (sec)"
                value={songForm.duration}
                onChange={(e) => setSongForm({ ...songForm, duration: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white font-mono-tabular"
              />
              <input
                type="date"
                value={songForm.releaseDate}
                onChange={(e) => setSongForm({ ...songForm, releaseDate: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white font-mono-tabular"
              />
            </div>

            {/* Cover URL + Upload */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#9893AC]">
                <span>Album Artwork URL</span>
                <label className="inline-flex items-center gap-1 text-violet-300 hover:text-white cursor-pointer">
                  <Upload className="w-3 h-3" />
                  {uploadingField === 'cover' ? 'Uploading...' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload('cover', f);
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                placeholder="/src/assets/images/... or https://..."
                value={songForm.coverUrl}
                onChange={(e) => setSongForm({ ...songForm, coverUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
              />
            </div>

            {/* Audio URL + Upload */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#9893AC]">
                <span>Authorized MP3 / WAV Audio URL</span>
                <label className="inline-flex items-center gap-1 text-violet-300 hover:text-white cursor-pointer">
                  <Upload className="w-3 h-3" />
                  {uploadingField === 'audio' ? 'Uploading...' : 'Upload Audio'}
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload('audio', f);
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                placeholder="/audio/midnight-echoes.wav or https://..."
                value={songForm.audioUrl}
                onChange={(e) => setSongForm({ ...songForm, audioUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
              />
            </div>

            <textarea
              rows={2}
              placeholder="Track description"
              value={songForm.description}
              onChange={(e) => setSongForm({ ...songForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white resize-none"
            />

            <div className="space-y-1.5">
              <p className="text-[11px] text-[#9893AC]">Moods (max 5)</p>
              <div className="flex flex-wrap gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleSongMood(m.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      songForm.moods.includes(m.id)
                        ? 'bg-violet-600 text-white'
                        : 'bg-white/6 text-[#9893AC] hover:text-white'
                    }`}
                  >
                    {m.id}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-5 pt-1 text-xs text-[#D6D2E4]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={songForm.featured}
                  onChange={(e) => setSongForm({ ...songForm, featured: e.target.checked })}
                  className="accent-violet-600"
                />
                Featured Spotlight
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={songForm.lyricsAvailable}
                  onChange={(e) => setSongForm({ ...songForm, lyricsAvailable: e.target.checked })}
                  className="accent-violet-600"
                />
                Lyrics Available
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Saving...' : editingSongId ? 'Save Changes' : 'Publish Track'}
            </button>
          </form>

          {/* Song Table */}
          <div className="lg:col-span-7 rounded-2xl bg-[#12101A] border border-white/[0.06] p-4 space-y-2 overflow-x-auto">
            <h2 className="font-display text-base font-semibold text-white px-2 pb-2">Catalog Tracks ({songs.length})</h2>
            <div className="divide-y divide-white/[0.05]">
              {songs.map((s) => (
                <div key={s.id} className="flex items-center gap-3 py-2.5 px-2">
                  <ArtworkImage
                    src={s.coverUrl}
                    alt={s.title}
                    accentColor={s.accentColor}
                    className="w-10 h-10 shrink-0"
                    rounded="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">{s.title}</p>
                    <p className="text-xs text-[#9893AC] truncate">
                      {s.artist} · {s.genre} · {formatTime(s.duration)} · {s.source === 'firestore' ? 'Cloud' : 'Built-in'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSongId(s.id);
                      setSongForm({ ...s });
                    }}
                    aria-label={`Edit ${s.title}`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/8"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {s.source === 'firestore' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteSongAdmin(s.id);
                        await refreshCatalog();
                        showToast('Track deleted from Firestore');
                      }}
                      aria-label={`Delete ${s.title}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ARTISTS TAB */}
      {tab === 'artists' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!artistForm.name.trim()) return;
              await upsertArtistAdmin(artistForm, true);
              await refreshCatalog();
              setArtistForm({ ...artistForm, name: '', bio: '' });
              showToast('Artist added');
            }}
            className="lg:col-span-4 rounded-2xl bg-[#12101A] border border-white/[0.06] p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-base font-semibold text-white">Add Artist</h2>
            <input
              type="text"
              required
              placeholder="Artist name"
              value={artistForm.name}
              onChange={(e) => setArtistForm({ ...artistForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Primary genre"
              value={artistForm.genre}
              onChange={(e) => setArtistForm({ ...artistForm, genre: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Image URL"
              value={artistForm.imageUrl}
              onChange={(e) => setArtistForm({ ...artistForm, imageUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
            />
            <textarea
              rows={2}
              placeholder="Short bio"
              value={artistForm.bio}
              onChange={(e) => setArtistForm({ ...artistForm, bio: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white resize-none"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold">
              Add Artist
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl bg-[#12101A] border border-white/[0.06] p-4 divide-y divide-white/[0.05]">
            {artists.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 py-2.5 px-2">
                <div className="flex items-center gap-3 min-w-0">
                  <ArtworkImage src={a.imageUrl} alt={a.name} rounded="full" className="w-10 h-10 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{a.name}</p>
                    <p className="text-xs text-[#9893AC] truncate">{a.genre}</p>
                  </div>
                </div>
                {!a.id.startsWith('artist-') && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteArtistAdmin(a.id);
                      await refreshCatalog();
                      showToast('Artist removed');
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ALBUMS TAB */}
      {tab === 'albums' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!albumForm.title.trim()) return;
              await upsertAlbumAdmin(albumForm, true);
              await refreshCatalog();
              setAlbumForm({ ...albumForm, title: '', artist: '', description: '' });
              showToast('Album added');
            }}
            className="lg:col-span-4 rounded-2xl bg-[#12101A] border border-white/[0.06] p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-base font-semibold text-white">Add Album</h2>
            <input
              type="text"
              required
              placeholder="Album title"
              value={albumForm.title}
              onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Artist name"
              value={albumForm.artist}
              onChange={(e) => setAlbumForm({ ...albumForm, artist: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Cover URL"
              value={albumForm.coverUrl}
              onChange={(e) => setAlbumForm({ ...albumForm, coverUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold">
              Add Album
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl bg-[#12101A] border border-white/[0.06] p-4 divide-y divide-white/[0.05]">
            {albums.map((al) => (
              <div key={al.id} className="flex items-center justify-between gap-3 py-2.5 px-2">
                <div className="flex items-center gap-3 min-w-0">
                  <ArtworkImage src={al.coverUrl} alt={al.title} rounded="md" className="w-10 h-10 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{al.title}</p>
                    <p className="text-xs text-[#9893AC] truncate">{al.artist} · {al.genre}</p>
                  </div>
                </div>
                {!al.id.startsWith('album-') && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteAlbumAdmin(al.id);
                      await refreshCatalog();
                      showToast('Album removed');
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GENRES TAB */}
      {tab === 'genres' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!genreForm.name.trim()) return;
              await upsertGenreAdmin(genreForm, true);
              await refreshCatalog();
              setGenreForm({ id: '', name: '', tagline: '', accentColor: '#7C3AED' });
              showToast('Genre added');
            }}
            className="lg:col-span-4 rounded-2xl bg-[#12101A] border border-white/[0.06] p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-base font-semibold text-white">Add Genre</h2>
            <input
              type="text"
              required
              placeholder="Genre name"
              value={genreForm.name}
              onChange={(e) => setGenreForm({ ...genreForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Short tagline"
              value={genreForm.tagline}
              onChange={(e) => setGenreForm({ ...genreForm, tagline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold">
              Add Genre
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl bg-[#12101A] border border-white/[0.06] p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {genres.map((g) => (
              <div key={g.id} className="p-3 rounded-xl bg-[#0B0912] border border-white/8 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{g.name}</p>
                  <p className="text-[11px] text-[#9893AC] line-clamp-2 mt-0.5">{g.tagline}</p>
                </div>
                {g.id.startsWith('genre-') && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteGenreAdmin(g.id);
                      await refreshCatalog();
                      showToast('Genre deleted');
                    }}
                    className="text-[#9893AC] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FEATURED PLAYLISTS TAB */}
      {tab === 'playlists' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!featuredPlForm.name.trim()) return;
              await createPlaylist({
                ...featuredPlForm,
                songIds: songs.slice(0, 4).map((s) => s.id),
                isPublic: true,
                isFeatured: true,
              });
              setFeaturedPlForm({ ...featuredPlForm, name: '', description: '' });
            }}
            className="lg:col-span-4 rounded-2xl bg-[#12101A] border border-white/[0.06] p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-base font-semibold text-white">Create Featured Playlist</h2>
            <input
              type="text"
              required
              placeholder="Playlist title"
              value={featuredPlForm.name}
              onChange={(e) => setFeaturedPlForm({ ...featuredPlForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white"
            />
            <textarea
              rows={2}
              placeholder="Description"
              value={featuredPlForm.description}
              onChange={(e) => setFeaturedPlForm({ ...featuredPlForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#09080D] border border-white/10 text-xs text-white resize-none"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold">
              Publish Featured Playlist
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl bg-[#12101A] border border-white/[0.06] p-4 divide-y divide-white/[0.05]">
            {featuredPlaylists.map((pl) => (
              <div key={pl.id} className="flex items-center justify-between gap-3 py-2.5 px-2">
                <div className="flex items-center gap-3 min-w-0">
                  <ArtworkImage src={pl.coverUrl} alt={pl.name} rounded="md" className="w-10 h-10 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{pl.name}</p>
                    <p className="text-xs text-[#9893AC] truncate">{pl.songIds.length} tracks · {pl.mood || 'Editorial'}</p>
                  </div>
                </div>
                {pl.ownerId !== 'vybe-editorial' && (
                  <button
                    type="button"
                    onClick={() => void deletePlaylist(pl.id)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* USERS TAB */}
      {tab === 'users' && (
        <div className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-white">Registered Users</h2>
          {usersLoading ? (
            <p className="text-xs text-[#9893AC] py-4">Loading user directory...</p>
          ) : users.length === 0 ? (
            <p className="text-xs text-[#9893AC] py-4">No registered users recorded in Firestore yet.</p>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {users.map((u) => (
                <div key={u.uid} className="flex items-center justify-between gap-4 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{u.displayName}</p>
                    <p className="text-[#9893AC] truncate">{u.email}</p>
                  </div>
                  <div className="text-right font-mono-tabular text-[#B7B2C8] shrink-0">
                    <p>{u.stats.totalPlays} plays</p>
                    <p className="text-[#9893AC]">{Math.round(u.stats.totalListeningSeconds / 60)} min</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Admin;
