# CineDeck Web — Movies & Series (Next.js)

The web version of CineDeck: browse movies and TV series with a cinematic
dark interface, powered by the official TMDB API.

- **Home rows** for Movies and TV Shows (Trending, Popular, Top Rated, In Theaters / On The Air)
- **Instant search** with Movies/TV toggle, genre chips and year filter (TMDB search + discover)
- **Detail modal**: backdrop, poster, rating, runtime, genres, overview, top cast, seasons & episodes browser (TV), "More Like This"
- **Official YouTube trailers** played in-app
- **Watchlist** stored per browser (localStorage)
- **Optional stream source**: a URL template (`{type}` `{id}` `{season}` `{episode}`) pointing to streams you are licensed to use
- **TMDB attribution** in the footer (required by the TMDB API terms)

Stack: Next.js 16 (App Router) · React 19 · Tailwind CSS v4 · TypeScript.

---

## Deploy to Vercel

The project is a standard Next.js app — Vercel needs **zero configuration**.

### 1. Push to a Git repository

```bash
git init
git add .
git commit -m "CineDeck web"
git remote add origin https://github.com/<you>/cinedeck-web.git
git push -u origin main
```

### 2. Import into Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New… → Project**
2. Import the `cinedeck-web` repository
3. Framework preset: **Next.js** (auto-detected). Build command `next build`,
   install `npm install` — leave everything at the defaults.
4. Click **Deploy**. Done — you get a `https://<project>.vercel.app` URL.

Or from the terminal: `npm i -g vercel && vercel` and follow the prompts.

### 3. (Recommended) Set your TMDB key as a server environment variable

1. Vercel dashboard → your project → **Settings → Environment Variables**
2. Add:

   | Key            | Value                    | Environment               |
   | -------------- | ------------------------ | ------------------------- |
   | `TMDB_API_KEY` | your TMDB v3 key         | Production + Preview + Dev |

3. Redeploy (**Deployments → ⋯ → Redeploy**).

With `TMDB_API_KEY` set, every TMDB request is proxied through the built-in
route handler `/api/tmdb/[...path]`, so **the key never appears in the browser
bundle** and visitors don't need to paste anything — the catalog loads
immediately for everyone.

> Important: use the plain name `TMDB_API_KEY`. Do **not** prefix it with
> `NEXT_PUBLIC_` — that would inline the key into client-side JavaScript,
> which is exactly what the proxy avoids.

### How the two data modes work

| Mode | When | Key location | Who provides data access |
| ---- | ---- | ------------ | ------------------------ |
| **Server mode** | `TMDB_API_KEY` env var set | Vercel environment (secret) | Your key, proxied server-side |
| **Visitor mode** | no env var | Each visitor's localStorage | Visitors paste their own free key |

The app checks `/api/tmdb-config` on load and switches automatically; the
Settings dialog shows which mode is active. Both modes are always available —
if you deploy without the env var, the site still works exactly like the
reference deployment.

---

## Local development

```bash
npm install
cp .env.example .env.local   # optional: add TMDB_API_KEY here
npm run dev                  # http://localhost:3000
```

`npm run build && npm start` for a production check.

## Project structure

```
app/
├── page.tsx                    # main client app (tabs, rows, search, watchlist, settings)
├── layout.tsx                  # metadata, fonts, theme color
├── api/
│   ├── tmdb-config/route.ts    # { hasServerKey } — picks the data mode
│   └── tmdb/[...path]/route.ts # server-side TMDB proxy (adds the env key)
└── globals.css                 # Tailwind v4 + cinematic dark theme
components/
├── PosterRow.tsx               # horizontal carousels + poster cards
└── DetailModal.tsx             # details, cast, seasons/episodes, trailer
lib/
└── tmdb.ts                     # typed TMDB client, mode detection, watchlist, stream template
```

## Attribution & content policy

- The footer carries the required notice: *"This product uses the TMDB API but
  is not endorsed or certified by TMDB."* Add the approved TMDB logo in an
  About/Credits section before wide distribution (see TMDB's branding rules).
- The app plays **official YouTube trailers** out of the box. The optional
  "Watch now" feature resolves a stream-source URL template that **you**
  configure — it must point to content you are licensed to use. The app does
  not ship any stream provider.
