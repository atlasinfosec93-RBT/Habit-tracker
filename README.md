# Cadence — Habit Tracking & Analytics

A minimalist, dark-first habit tracking dashboard with interactive analytics, streak tracking, calendar history, and offline-first persistence. Built with React + Vite, deployable to GitHub Pages, and shipped as a native Android APK via Capacitor.

![Cadence screenshot](https://img.shields.io/badge/status-live-10B981) ![License](https://img.shields.io/badge/license-Apache--2.0-blue)

## ✨ Features

- **Daily habit tracking** — check off habits with one tap, with haptic feedback on mobile
- **Streaks & analytics** — current/best streaks, weekly activity charts, trend areas, category donuts
- **Calendar history** — day-by-day drill-down with a detail drawer
- **Categories** — color-coded categories with icons
- **Study schedule & 9-day recap** — plan sessions and reflect
- **Lifestyle tracking** — broader wellness metrics
- **Offline-first** — all data persists in `localStorage` (no backend required)
- **Demo mode** — explore with sample data before committing
- **Dark-first UI** — JetBrains Mono + Plus Jakarta Sans, animated transitions via Framer Motion

## 🚀 Live Demo

GitHub Pages: https://atlasinfosec93-rbt.github.io/Habit-tracker/

## 📱 Android APK

A native Android build is produced by CI and attached to each release:

**Direct download:** https://github.com/atlasinfosec93-RBT/Habit-tracker/releases/latest/download/app-debug.apk

Or grab a specific version from the [Releases page](https://github.com/atlasinfosec93-RBT/Habit-tracker/releases).

## 🛠️ Tech Stack

- React 19 + TypeScript
- Vite 8 (rolldown)
- Tailwind CSS 4
- Framer Motion
- Lucide React icons
- Capacitor 8 (Android)
- Vitest (unit tests)

## 📦 Getting Started

### Prerequisites

- Node.js >= 24
- npm

### Install & run locally

```bash
git clone https://github.com/atlasinfosec93-RBT/Habit-tracker.git
cd Habit-tracker
npm ci --legacy-peer-deps
npm run dev
```

Open http://localhost:3000

### Build for production

```bash
npm run build
npm run preview
```

### Build the Android APK locally

Requires Android SDK + JDK 21:

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

The APK lands at `android/app/build/outputs/apk/debug/app-debug.apk`.

## 🧪 Tests

```bash
npx vitest run
```

## 📁 Project Structure

```
src/
  App.tsx                # root router & modals
  components/            # reusable UI (AppShell, HabitCard, charts, …)
  context/HabitContext.tsx
  views/                 # page-level views
  utils/                 # storage, dates, streaks, analytics, …
  types/habit.ts
android/                 # Capacitor native project
.github/workflows/       # deploy (Pages) + build (APK) CI
```

## 🤝 Contributing

Issues and PRs welcome. Please run `npm run lint` (type-check) before submitting.

## 📄 License

Apache-2.0 — see the file headers for details.
