import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Keyboard,
  LogOut,
  Save,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PWAInstallButton } from '../components/common/PWAInstallButton';
import { SongRow } from '../components/music/SongRow';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import type { AudioQualityPreference, ThemePreference } from '../types/user';
import { formatTotalListeningTime } from '../utils/formatTime';
import { BLUEPRINT_LIMITS } from '../utils/validation';

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, isAdmin, preferences, updateProfile, updatePreferences, logout } = useAuth();
  const { history, songs, likedSongIds, userPlaylists, getSongById, showToast } = useLibrary();

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || user?.photoURL || '');
  const [saving, setSaving] = useState(false);

  // Listening Statistics calculated from real history & profile stats
  const statsSummary = useMemo(() => {
    const songCounts = new Map<string, number>();
    const artistCounts = new Map<string, number>();
    const genreCounts = new Map<string, number>();
    let historySeconds = 0;

    for (const h of history) {
      songCounts.set(h.songId, (songCounts.get(h.songId) || 0) + 1);
      artistCounts.set(h.artist, (artistCounts.get(h.artist) || 0) + 1);
      genreCounts.set(h.genre, (genreCounts.get(h.genre) || 0) + 1);
      historySeconds += h.durationListened;
    }

    const topSongs = Array.from(songCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([songId, plays]) => ({ song: getSongById(songId), plays }))
      .filter((x): x is { song: NonNullable<typeof x.song>; plays: number } => Boolean(x.song));

    const topArtists = Array.from(artistCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const topGenres = Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const totalSeconds = Math.max(profile?.stats.totalListeningSeconds || 0, historySeconds);
    const totalPlays = Math.max(profile?.stats.totalPlays || 0, history.length);

    return { topSongs, topArtists, topGenres, totalSeconds, totalPlays };
  }, [history, profile?.stats, getSongById]);

  const discoveredSongs = useMemo(() => {
    const playedIds = new Set(history.map((h) => h.songId));
    return songs.filter((s) => !playedIds.has(s.id)).slice(0, 4);
  }, [songs, history]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ displayName, photoURL, bio });
      showToast('Profile updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 pt-6 md:pt-8 space-y-10 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-violet-600/25 border border-violet-400/30 overflow-hidden flex items-center justify-center shrink-0">
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon className="w-7 h-7 text-violet-200" />
            )}
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {profile?.displayName || user?.displayName || 'Guest Listener'}
            </h1>
            <p className="text-xs text-[#9893AC] mt-1">
              {user ? user.email : 'Guest Session'} · {likedSongIds.length} liked · {userPlaylists.length} playlists
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-200 text-xs font-semibold hover:bg-indigo-600/30 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Dashboard
            </Link>
          )}
          {user ? (
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-white text-xs font-medium transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Listening Statistics Overview */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-violet-400" />
          Listening Statistics
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#12101A] border border-white/[0.06]">
            <p className="text-xs text-[#9893AC]">Total Listening Time</p>
            <p className="font-display text-2xl font-bold text-white mt-1 tabular-nums">
              {formatTotalListeningTime(statsSummary.totalSeconds)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#12101A] border border-white/[0.06]">
            <p className="text-xs text-[#9893AC]">Tracks Played</p>
            <p className="font-display text-2xl font-bold text-white mt-1 tabular-nums">
              {statsSummary.totalPlays}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#12101A] border border-white/[0.06]">
            <p className="text-xs text-[#9893AC]">Top Artist</p>
            <p className="font-display text-lg font-bold text-white mt-1.5 truncate">
              {statsSummary.topArtists[0]?.[0] || 'Play music to unlock'}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#12101A] border border-white/[0.06]">
            <p className="text-xs text-[#9893AC]">Favorite Genre</p>
            <p className="font-display text-lg font-bold text-white mt-1.5 truncate">
              {statsSummary.topGenres[0]?.[0] || 'Play music to unlock'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Most Played Tracks</h3>
            {statsSummary.topSongs.length === 0 ? (
              <p className="text-xs text-[#9893AC] py-4">
                Start playing tracks to populate your most replayed list.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.04]">
                {statsSummary.topSongs.map(({ song, plays }, idx) => (
                  <div key={song.id} className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <SongRow song={song} index={idx} showAlbum={false} />
                    </div>
                    <span className="text-xs font-mono-tabular text-violet-300 pr-2 shrink-0">
                      {plays}x
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-5 space-y-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-white">Top Artists &amp; Genres</h3>
              {statsSummary.topArtists.length === 0 ? (
                <p className="text-xs text-[#9893AC] mt-2">
                  Your artist and genre breakdown will appear as you listen.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {statsSummary.topArtists.map(([artistName, count]) => (
                    <div key={artistName} className="flex items-center justify-between text-xs">
                      <span className="text-zinc-200">{artistName}</span>
                      <span className="font-mono-tabular text-[#9893AC]">{count} plays</span>
                    </div>
                  ))}
                  {statsSummary.topGenres.length > 0 && (
                    <div className="pt-3 border-t border-white/8 flex flex-wrap gap-x-3 gap-y-1 text-xs text-violet-300">
                      {statsSummary.topGenres.map(([g, c]) => (
                        <span key={g} className="tabular-nums">
                          {g} ({c})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {discoveredSongs.length > 0 && (
              <div className="pt-4 border-t border-white/8 space-y-2">
                <h3 className="font-display text-sm font-semibold text-white">Discover Next</h3>
                {discoveredSongs.map((s, idx) => (
                  <SongRow key={s.id} song={s} index={idx} showAlbum={false} contextQueue={discoveredSongs} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Profile Editor & Persistent Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Form */}
        <section className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Edit Profile</h2>
          {!user ? (
            <p className="text-sm text-[#9893AC]">
              Sign in with Google or Email to customize your profile and sync changes to Firestore.
            </p>
          ) : (
            <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-[#9893AC] mb-1.5">
                  Display Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#09080D] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label htmlFor="prof-avatar" className="block text-xs font-medium text-[#9893AC] mb-1.5">
                  Avatar URL
                </label>
                <input
                  id="prof-avatar"
                  type="url"
                  maxLength={BLUEPRINT_LIMITS.URL_MAX}
                  value={photoURL}
                  onChange={(e) => setPhotoURL(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#09080D] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label htmlFor="prof-bio" className="block text-xs font-medium text-[#9893AC] mb-1.5">
                  Bio
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  maxLength={BLUEPRINT_LIMITS.BIO_MAX}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell listeners what genres move you..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#09080D] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </section>

        {/* Preferences & Keyboard Shortcuts */}
        <section className="rounded-2xl bg-[#12101A] border border-white/[0.06] p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-violet-400" />
            Preferences
          </h2>

          {/* Theme Palette */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#9893AC]">Surface Theme</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'obsidian', label: 'Obsidian' },
                  { id: 'midnight', label: 'Midnight Blue' },
                  { id: 'violet', label: 'Deep Violet' },
                ] as { id: ThemePreference; label: string }[]
              ).map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => updatePreferences({ theme: theme.id })}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium border transition-colors ${
                    preferences.theme === theme.id
                      ? 'bg-violet-600/20 border-violet-500 text-white'
                      : 'bg-[#09080D] border-white/10 text-[#9893AC] hover:text-white'
                  }`}
                >
                  {preferences.theme === theme.id && <Check className="w-3.5 h-3.5 text-violet-300" />}
                  {theme.label}
                </button>
              ))}
            </div>
          </div>

          {/* Audio Quality */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#9893AC]">
              Preferred Stream Quality (applies when source supports multiple bitrates)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'standard', label: 'Standard' },
                  { id: 'high', label: 'High' },
                  { id: 'lossless', label: 'Lossless' },
                ] as { id: AudioQualityPreference; label: string }[]
              ).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => updatePreferences({ audioQuality: q.id })}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border transition-colors ${
                    preferences.audioQuality === q.id
                      ? 'bg-violet-600/20 border-violet-500 text-white'
                      : 'bg-[#09080D] border-white/10 text-[#9893AC] hover:text-white'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Playback Toggles */}
          <div className="space-y-3 pt-1">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-sm text-white font-medium">Autoplay Next Track</p>
                <p className="text-xs text-[#9893AC]">Automatically advance through your queue</p>
              </div>
              <input
                type="checkbox"
                checked={preferences.autoplay}
                onChange={(e) => updatePreferences({ autoplay: e.target.checked })}
                className="w-4 h-4 accent-violet-600"
              />
            </label>
          </div>

          {/* PWA Install Trigger */}
          <div className="pt-2">
            <PWAInstallButton />
          </div>

          {/* Keyboard Shortcuts Reference */}
          <div className="pt-4 border-t border-white/8 space-y-2">
            <p className="text-xs font-medium text-white flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-violet-400" />
              Keyboard Shortcuts
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#9893AC]">
              <div><span className="font-mono-tabular text-white">Space</span> — Play / Pause</div>
              <div><span className="font-mono-tabular text-white">← / →</span> — Seek ±5s</div>
              <div><span className="font-mono-tabular text-white">↑ / ↓</span> — Volume ±5%</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Profile;
