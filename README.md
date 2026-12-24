# Nephthya Anya — Interactive 3D VTuber Landing Page

A 100% static, zero-backend, zero-database landing page dedicated to **Nephthya Anya** (`Nephthya Anya Ch. [ UVER ID ]`), Indonesian & English bilingual VTuber from **UVER ID 3rd Generation**.

## Key Features

- **Interactive Scroll-Driven 3D Visual Engine (`js/scene3d.js`)**: Real-time zero-dependency Canvas 3D renderer featuring a lit Egyptian Twilight Crystal octahedron, triple orbital astrolabe rings, a rotating 3D Ankh emblem (`☥`), floating 3D crystal shards, and depth-sorted celestial dust reacting smoothly to scroll progress, scroll velocity, and mouse movement.
- **3D Interactive Tilt Cards & Hero Stage**: Perspective 3D card tilt with dynamic specular glare and a 3D orbital stage for Nephthya's key visual and showcase pedestal.
- **Split Persona Dual-Theme Toggle**: Switch between **Twilight Dark** (Obsidian, Egyptian Gold & Rose) and **Divine Light** (Celestial Alabaster, Gold & Rose) persisted in `localStorage`.
- **Bilingual Support (`EN / ID`)**: Instant client-side English & Indonesian translation powered by `js/data.js`.
- **Complete VTuber Information Hub**:
  - Full Character Sheet (debut date, birthday, zodiac, height/weight, oshi mark, fan name, likes & dislikes)
  - Lore & Split Persona overview
  - Filterable Content Hub (`All`, `Streams`, `Music & Karaoke`, `Intro & Freetalk`) with delayed desktop hover previews, automatic YouTube thumbnail fallback (`maxresdefault` → `hqdefault`), and an embedded modal video player
  - Weekly Schedule with live timezone converter (`WIB`, `WITA`, `WIT`, `UTC`)
  - Character Artwork Gallery with interactive 3D pedestal & Lightbox viewer
  - Official Hashtags with one-click Copy to Clipboard & UVER ID official stream guidelines
  - Trakteer Support CTA, clean SVG Social Media links, Credits (`@jaeminhohoho`, `@AryasetyaKanisu`, `UVER ID`), and Business Contact copy button
  - Upgraded Floating Background Music Player with volume slider & `localStorage` persistence
- **Performance & SEO**: WebP-optimized character assets (`<picture>` with PNG/JPG fallbacks), Open Graph & Twitter Card metadata, custom favicon, JSON-LD `Person` schema, WCAG AA contrast, and `prefers-reduced-motion` support.

## Project Structure

```text
.
├── index.html
├── 404.html
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── data.js       # Editable VTuber data, videos, schedule, and EN/ID copy
│   ├── scene3d.js    # Interactive scroll-driven 3D Canvas engine
│   └── script.js     # UI interactions, modals, i18n, tilt, and BGM player
└── assets/
    ├── audio/
    │   └── background-music.mp3
    └── images/
        ├── favicon-32.png
        ├── apple-touch-icon.png
        ├── og-cover.jpg
        └── character/
            ├── nephthya-main.webp / .png
            ├── nephthya-profile.webp / .jpg
            └── nephthya-showcase.webp / .png
```

## Running Locally

No build tools or package installs are required. Serve the folder with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Updating Content

Edit `js/data.js` to add new YouTube stream/cover IDs, adjust the weekly schedule, or update hashtags and bilingual copy without touching `index.html`.
