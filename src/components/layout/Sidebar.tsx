import React from 'react';
import {
  Clock,
  Compass,
  Heart,
  Home,
  Library,
  ListMusic,
  LogIn,
  PlusSquare,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { BrandLogo } from '../common/BrandLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';

interface SidebarProps {
  onOpenCreatePlaylist: () => void;
}

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
    isActive
      ? 'bg-violet-600/18 text-white'
      : 'text-[#9893AC] hover:text-white hover:bg-white/[0.04]'
  }`;

export const Sidebar: React.FC<SidebarProps> = ({ onOpenCreatePlaylist }) => {
  const navigate = useNavigate();
  const { user, profile, isAdmin } = useAuth();
  const { userPlaylists, likedSongIds } = useLibrary();

  return (
    <aside
      aria-label="Primary navigation"
      className="hidden md:flex flex-col w-[248px] shrink-0 bg-[#0D0B14] border-r border-white/8 select-none"
    >
      {/* Brand */}
      <div className="px-5 pt-5 pb-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="focus-visible:outline-2 focus-visible:outline-violet-400 rounded-lg"
        >
          <BrandLogo size="md" />
        </button>
      </div>

      {/* Core Navigation */}
      <nav className="px-3 space-y-1">
        <NavLink to="/" end className={navItemClass}>
          <Home className="w-4 h-4 shrink-0" />
          Home
        </NavLink>
        <NavLink to="/explore" className={navItemClass}>
          <Compass className="w-4 h-4 shrink-0" />
          Explore
        </NavLink>
        <NavLink to="/search" className={navItemClass}>
          <Search className="w-4 h-4 shrink-0" />
          Search
        </NavLink>
        <NavLink to="/library" className={navItemClass}>
          <Library className="w-4 h-4 shrink-0" />
          Your Library
        </NavLink>
      </nav>

      {/* Personal Shortcuts */}
      <div className="px-3 mt-5 pt-5 border-t border-white/8 space-y-1">
        <NavLink
          to="/library?tab=liked"
          className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-[#9893AC] hover:text-white hover:bg-white/[0.04] transition-colors"
        >
          <span className="flex items-center gap-3">
            <Heart className="w-4 h-4 text-violet-400 shrink-0" />
            Liked Songs
          </span>
          <span className="text-xs font-mono-tabular text-[#6F6A85]">{likedSongIds.length}</span>
        </NavLink>

        <NavLink
          to="/library?tab=recent"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-[#9893AC] hover:text-white hover:bg-white/[0.04] transition-colors"
        >
          <Clock className="w-4 h-4 shrink-0" />
          Recently Played
        </NavLink>

        <button
          type="button"
          onClick={onOpenCreatePlaylist}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-violet-300 hover:text-white hover:bg-violet-600/15 transition-colors text-left"
        >
          <PlusSquare className="w-4 h-4 shrink-0" />
          Create Playlist
        </button>
      </div>

      {/* User Playlists */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 mt-4 pt-3 border-t border-white/6">
        <p className="px-3 mb-2 text-xs font-medium text-[#6F6A85]">Your Playlists</p>
        {userPlaylists.length === 0 ? (
          <p className="px-3 py-2 text-xs text-[#6F6A85] leading-relaxed">
            No custom playlists yet. Create one to collect your favorite tracks.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {userPlaylists.map((pl) => (
              <li key={pl.id}>
                <NavLink
                  to={`/playlist/${pl.id}`}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors truncate ${
                      isActive ? 'bg-white/10 text-white' : 'text-[#9893AC] hover:text-white hover:bg-white/[0.04]'
                    }`
                  }
                >
                  <ListMusic className="w-3.5 h-3.5 shrink-0 text-violet-400/80" />
                  <span className="truncate">{pl.name}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Bottom Utility Zone */}
      <div className="p-3 border-t border-white/8 space-y-2">
        {isAdmin && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600/25 text-indigo-200 border border-indigo-500/30'
                  : 'text-indigo-300 hover:bg-indigo-500/12'
              }`
            }
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Admin Dashboard
          </NavLink>
        )}

        <PWAInstallButton />

        {user ? (
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                isActive ? 'bg-white/10 text-white' : 'text-[#D6D2E4] hover:bg-white/6'
              }`
            }
          >
            <div className="w-7 h-7 rounded-full bg-violet-600/30 border border-violet-400/30 flex items-center justify-center overflow-hidden shrink-0">
              {profile?.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-3.5 h-3.5 text-violet-200" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {profile?.displayName || user.displayName || 'Listener'}
              </p>
              <p className="text-[11px] text-[#9893AC] truncate">Profile &amp; Settings</p>
            </div>
          </NavLink>
        ) : (
          <NavLink
            to="/login"
            className="flex items-center justify-center gap-2 w-full px-3 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In / Sync Library
          </NavLink>
        )}
      </div>
    </aside>
  );
};
