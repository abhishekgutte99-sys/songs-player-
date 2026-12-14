import React, { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LoadingSplash } from './components/common/LoadingSplash';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider } from './context/AuthContext';
import { LibraryProvider } from './context/LibraryContext';
import { PlayerProvider } from './context/PlayerContext';

// Lazy-loaded route chunks for optimal performance
const Home = lazy(() => import('./pages/Home'));
const Explore = lazy(() => import('./pages/Explore'));
const Search = lazy(() => import('./pages/Search'));
const Library = lazy(() => import('./pages/Library'));
const PlaylistPage = lazy(() => import('./pages/Playlist'));
const NowPlaying = lazy(() => import('./pages/NowPlaying'));
const Login = lazy(() => import('./pages/Login'));
const Profile = lazy(() => import('./pages/Profile'));
const Admin = lazy(() => import('./pages/Admin'));

const PageFallback: React.FC = () => (
  <div className="max-w-7xl mx-auto px-6 py-10 space-y-6 animate-pulse">
    <div className="h-8 w-56 rounded-lg bg-white/8" />
    <div className="h-56 w-full rounded-3xl bg-white/6" />
    <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="aspect-square rounded-2xl bg-white/6" />
      ))}
    </div>
  </div>
);

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 750);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <LibraryProvider>
          <PlayerProvider>
            <AnimatePresence>{showSplash && <LoadingSplash />}</AnimatePresence>
            <BrowserRouter>
              <Routes>
                <Route element={<AppShell />}>
                  <Route
                    index
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <Home />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/explore"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <Explore />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/search"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <Search />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/library"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <Library />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/playlist/:id"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <PlaylistPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/now-playing"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <NowPlaying />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/login"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <Login />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <Profile />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <Admin />
                      </Suspense>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </PlayerProvider>
        </LibraryProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
