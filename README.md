# StreamX – Motion Video Player

A **mobile-first** custom video player application built with **React 19**, **Vite 7**, **TypeScript**, **Tailwind CSS v4**, and **Motion v12**. Inspired by the YouTube mobile experience with smooth playback, gesture-based interactions, and a clean, premium UI.

> **Live Demo**: _[Add your deployed URL here]_

---

## ✨ Features

### 1. Home Page – Video Feed
- **Category Groups** – Videos are organized into scrollable sections: Tech, Travel, Food, Music, Gaming, and Science.
- **Rich Video Cards** – Each card shows a thumbnail, title, duration badge, and category pill.
- **Infinite Scrolling** – `IntersectionObserver`-powered virtualization for progressive loading within each category.
- **Category Filter Chips** – Tap a chip to filter the feed to a single category with animated transitions.
- **Responsive Grid** – 1-column on mobile, 2-columns on tablets, 3-columns on desktop.

### 2. Full-Page Video Player
- **Auto-Play on Open** – Playback begins immediately when a video is selected.
- **Custom Controls** – Play/Pause, Skip ±10s, seek bar, volume slider, current time / total duration.
- **Seekable Progress Bar** – Draggable scrubber with buffered-range indicator and hover-preview thumbnails (desktop).
- **Visual Skip Feedback** – Animated burst bubbles on ±10 second skip actions.
- **Play/Pause Feedback** – Centered icon animation on toggle (desktop click, touch controls).
- **Keyboard Shortcuts** – Space (play/pause), ← (skip back), → (skip forward).
- **Fullscreen** – Native Fullscreen API with vendor-prefix fallbacks (webkit).
- **First-Use Hints** – Brief gesture hints shown once, saved in localStorage.

### 3. In-Player Related Videos
- **Swipe/Scroll Up** – Reveals a filtered list of same-category videos.
- **Wheel-to-Open** (desktop) – Scroll down on the player triggers the panel.
- **Instant Switch** – Selecting a related video immediately switches playback and auto-plays.
- **Virtualized List** – Row-based windowing for smooth scrolling over large datasets.
- **Touch/Wheel Dismiss** – Swipe down or scroll up to close the panel.

### 4. Drag-to-Minimize (Picture-in-App)
- **Drag Down** – Pull the player downward to minimize into a bottom mini-player bar.
- **Mini-Player** – Shows a small video preview (continues playing), title, category, and control buttons: Play/Pause, PiP, Maximize, Close.
- **Persistent Browsing** – Mini-player stays visible while scrolling the home feed.
- **Tap to Restore** – Tap the mini-player to expand back to full-screen mode.

### 5. Bonus Features
- **Auto-Play Next** – When a video ends, a 2-second countdown appears with the next video title. Cancel option included.
- **HLS Streaming** – Natively plays `.m3u8` streams via `hls.js` with MP4 fallback.
- **Browser Picture-in-Picture** – Native PiP API integration (desktop).
- **Volume Control** – Expandable slider on desktop with mute/unmute toggle.
- **60fps Animations** – Hardware-accelerated transforms, `will-change`, spring physics via Motion.

---

## 🏗 Architecture

```
src/
├── app/                    # Entry point, root component, global styles
│   ├── App.tsx             # Root orchestrator
│   ├── main.tsx            # ReactDOM render
│   └── styles/globals.css  # Design tokens, base, components
├── pages/
│   └── home/               # Home page + Header component
├── features/
│   ├── feed/               # VideoFeed + VideoCard components
│   └── player/             # Player shell, FullPlayer, MiniPlayer,
│                           # SeekBar, Controls, Overlay, RelatedPanel
│                           # + useVideoPlayer hook
└── shared/
    ├── data/videos.ts      # Video dataset (21 items, 6 categories)
    ├── types/index.ts      # VideoItem, VideoCategory types
    └── utils/              # cn(), formatTime(), groupByCategory()
```

**4-Layer Feature-Based** architecture: `app` → `pages` → `features` → `shared`.

---

## 🛠 Tech Stack

| Layer       | Technology                              |
|-------------|----------------------------------------|
| Framework   | React 19 + Vite 7                       |
| Language    | TypeScript (strict mode)               |
| Styling     | Tailwind CSS v4 + custom CSS           |
| Animations  | Motion v12 (Framer Motion)             |
| HLS         | hls.js                                 |
| Utilities   | clsx + tailwind-merge                  |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** ≥ 18
- **npm** ≥ 9

### Install & Run

```bash
# Clone the repo
git clone <your-repo-url>
cd <project-folder>

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
npm run preview   # Preview the production build locally
```

The production build outputs to `dist/`.

---

## 📱 Responsive Design

| Breakpoint | Layout                                         |
|------------|------------------------------------------------|
| Mobile     | Single-column feed, touch gesture controls    |
| Tablet     | 2-column feed, hybrid touch/pointer controls  |
| Desktop    | 3-column feed, hover previews, volume slider  |

---

## ⌨ Keyboard Shortcuts (Full Player)

| Key   | Action             |
|-------|--------------------|
| Space | Play / Pause       |
| ←     | Skip back 10s      |
| →     | Skip forward 10s   |

---

## 📝 License

MIT
