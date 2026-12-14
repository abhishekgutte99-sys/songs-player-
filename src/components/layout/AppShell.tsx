import React, { useState } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { BrandLogo } from '../common/BrandLogo';
import { OfflineIndicator } from '../common/OfflineIndicator';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { Toast } from '../common/Toast';
import { BottomPlayer } from '../player/BottomPlayer';
import { MiniPlayer } from '../player/MiniPlayer';
import { QueueDrawer } from '../player/QueueDrawer';
import { PlaylistModal } from '../playlist/PlaylistModal';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';

export const AppShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isEmailVerified, resendVerificationEmail, isAdmin } = useAuth();
  const { createPlaylist, showToast } = useLibrary();
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const isNowPlaying = location.pathname === '/now-playing';

  return (
    <div className="h-screen w-full flex flex-col bg-[var(--vybe-bg)] text-[var(--vybe-text)] overflow-hidden">
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {!isNowPlaying && <Sidebar onOpenCreatePlaylist={() => setCreateModalOpen(true)} />}

        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative">
          {/* Compact mobile header (hidden on desktop and on full-screen Now Playing) */}
          {!isNowPlaying && (
            <header className="md:hidden flex items-center justify-between px-4 h-13 border-b border-white/8 bg-[#0D0B14]/90 backdrop-blur-md shrink-0">
              <Link to="/" aria-label="VYBE Home">
                <BrandLogo size="sm" />
              </Link>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Link
                    to="/admin"
                    aria-label="Admin Dashboard"
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-indigo-300 hover:bg-white/8"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </Link>
                )}
                <PWAInstallButton compact />
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(true)}
                  aria-label="Create playlist"
                  className="w-9 h-9 rounded-lg bg-violet-600/20 text-violet-300 flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </header>
          )}

          {/* Email verification notice for newly registered email/password users */}
          {user && !isEmailVerified && !isNowPlaying && (
            <div className="px-4 py-2 bg-amber-500/15 border-b border-amber-500/25 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span>
                Verify your email address ({user.email}) to enable cloud sync across devices.
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await resendVerificationEmail();
                    showToast('Verification email sent');
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Could not send email');
                  }
                }}
                className="underline font-medium hover:text-white whitespace-nowrap"
              >
                Resend verification link
              </button>
            </div>
          )}

          <main
            className={`flex-1 overflow-y-auto min-h-0 ${
              isNowPlaying ? '' : 'pb-36 md:pb-10'
            }`}
          >
            <Outlet context={{ openCreatePlaylist: () => setCreateModalOpen(true) }} />
          </main>
        </div>
      </div>

      {!isNowPlaying && <BottomPlayer />}
      {!isNowPlaying && <MiniPlayer />}
      {!isNowPlaying && <MobileNav />}

      <QueueDrawer />
      <Toast />
      <OfflineIndicator />

      <PlaylistModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSubmit={async (data) => {
          const created = await createPlaylist(data);
          navigate(`/playlist/${created.id}`);
        }}
      />
    </div>
  );
};
