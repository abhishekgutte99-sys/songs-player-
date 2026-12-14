# VYBE — Music Streaming Web Application

> **Feel Every Beat. Live Every Moment.**

VYBE is a responsive, production-ready music streaming web application built with React, TypeScript, Vite, Tailwind CSS, Framer Motion (`motion`), Firebase Authentication, Cloud Firestore, Firebase Storage, HTML5 Audio API, Media Session API, and PWA support.

---

## Core Capabilities

- **Continuous Singleton Audio Engine**: Play, pause, previous/next, seek, volume/mute, shuffle, repeat one/all, buffering states, graceful error handling, Web Audio API visualizer, and OS lock-screen controls via Media Session API.
- **Interactive Queue & Keyboard Shortcuts**: Reorder, remove, play next, add to queue, plus keyboard shortcuts (`Space`, `←`/`→`, `↑`/`↓`) guarded against text inputs.
- **Discovery & Search**: Instant suggestions, category filters, recent/popular searches, 14 genres (Bollywood, Telugu, Hindi, Marathi, English, Punjabi, Tamil, Hip-hop, Pop, Classical, Lo-fi, Electronic, Romantic, Sad songs), and 8 mood collections.
- **Personal Music Library**: Liked songs, saved albums, followed artists, custom playlists (create, rename, artwork customization, reorder tracks, delete), and listening history/statistics synced to Firestore with `localStorage` fallback for guests.
- **Synchronized Lyrics**: Decoupled `lyricsService.ts` supporting auto-scrolling synchronized timestamps, unsynchronized notes, and clear unavailable states.
- **RBAC Admin Dashboard**: Protected by Firebase Authentication and hardened Firestore security rules (`firestore.rules`) for managing tracks, artists, albums, genres, featured playlists, and viewing platform user statistics.
- **PWA & Offline Support**: Configured with `vite-plugin-pwa`, Web App Manifest, 192/512/maskable/Apple touch PNG icons, runtime caching, offline indicator, and in-app install prompts.

---

## Local Development

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

### Regenerating Studio Demo Audio & PWA Icons

Built-in CC0 studio demo WAV tracks (`public/audio/*.wav`) and PWA PNG icons (`public/pwa-*.png`, `public/apple-touch-icon.png`) can be regenerated anytime via:

```bash
node scripts/generate-media.mjs
```

---

## Firebase Configuration

1. In the Firebase Console, open your project's **Authentication → Sign-in method** tab:
   - **Google Sign-In** is enabled automatically.
   - To enable **Email/Password** registration, login, and password resets, toggle **Email/Password** to **Enabled**.
2. Review and audit `firestore.rules` before sharing broadly, then deploy with:
   ```bash
   firebase deploy --only firestore:rules
   ```
3. To enable direct album art / authorized MP3 uploads in the Admin Dashboard, activate **Firebase Storage** in your Firebase Console and configure admin-only Storage security rules.
4. For external deployments (such as Vercel), copy `.env.example` to `.env.local` and set your `VITE_FIREBASE_*` variables.

---

## Deploying to Vercel

1. Push this repository to GitHub (ensure `.env` and `.env.local` are ignored via `.gitignore`).
2. Import the repository in [Vercel](https://vercel.com/new).
3. Framework Preset: **Vite** (`npm run build`, output directory: `dist`).
4. Add environment variables from `.env.example` in **Project Settings → Environment Variables**.
5. SPA routing and asset caching headers are preconfigured in `vercel.json`.
6. Add your Vercel deployment domain to **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works in production.
