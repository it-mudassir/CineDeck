"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import DetailModal from "@/components/DetailModal";
import PosterRow, { PosterCard } from "@/components/PosterRow";
import {
  Genre,
  Item,
  PageResponse,
  TmdbError,
  displayTitle,
  getKey,
  getStreamTemplate,
  hasServerKey,
  isTv,
  setKey,
  setStreamTemplate,
  tmdb,
  watchlist,
  watchlistRemove,
  typeOf,
} from "@/lib/tmdb";

type Tab = "movies" | "tv" | "search" | "watchlist";

const MOVIE_ROWS = [
  { title: "Trending Now", path: "trending/movie/week" },
  { title: "Popular", path: "movie/popular" },
  { title: "Top Rated", path: "movie/top_rated" },
  { title: "In Theaters", path: "movie/now_playing" },
];

const TV_ROWS = [
  { title: "Trending Now", path: "trending/tv/week" },
  { title: "Popular Series", path: "tv/popular" },
  { title: "Top Rated Series", path: "tv/top_rated" },
  { title: "On The Air", path: "tv/on_the_air" },
];

type RowState = { items: Item[]; loading: boolean; error: string | null };

export default function Home() {
  const [keyReady, setKeyReady] = useState<boolean | null>(null);
  const [serverMode, setServerMode] = useState(false);
  const [tab, setTab] = useState<Tab>("movies");
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [selected, setSelected] = useState<Item | null>(null);
  const [wlVersion, setWlVersion] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  // settings modal state
  const [showSettings, setShowSettings] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [tplInput, setTplInput] = useState("");

  // search state
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"movie" | "tv">("movie");
  const [yearFilter, setYearFilter] = useState("");
  const [genreId, setGenreId] = useState<number | null>(null);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [results, setResults] = useState<Item[] | null>(null);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    hasServerKey().then((server) => {
      setServerMode(server);
      setKeyInput(getKey());
      setTplInput(getStreamTemplate());
      setKeyReady(server || getKey() !== "");
    });
  }, []);

  const loadRow = useCallback(
    async (path: string) => {
      setRows((prev) => ({
        ...prev,
        [path]: prev[path] ?? { items: [], loading: true, error: null },
      }));
      try {
        const page = await tmdb<PageResponse<Item>>(path);
        setRows((prev) => ({ ...prev, [path]: { items: page.results, loading: false, error: null } }));
      } catch (e) {
        const msg =
          e instanceof TmdbError && e.code === "invalid-key"
            ? "TMDB key invalid — update it in Settings"
            : "Couldn't load this row";
        setRows((prev) => ({ ...prev, [path]: { items: [], loading: false, error: msg } }));
      }
    },
    []
  );

  // load rows for a tab when it becomes active (once)
  useEffect(() => {
    if (!keyReady) return;
    const defs = tab === "movies" ? MOVIE_ROWS : tab === "tv" ? TV_ROWS : [];
    defs.forEach((d) => {
      if (!rows[d.path]) loadRow(d.path);
    });
  }, [tab, keyReady, loadRow, rows]);

  // genres for the active search mode
  useEffect(() => {
    if (!keyReady || tab !== "search") return;
    setGenreId(null);
    tmdb<{ genres: Genre[] }>(`genre/${mode}/list`)
      .then((d) => setGenres(d.genres))
      .catch(() => setGenres([]));
  }, [mode, tab, keyReady]);

  const runSearch = useCallback(async () => {
    const q = query.trim();
    const y = yearFilter.trim();
    if (!q && genreId === null && !y) {
      setResults(null);
      return;
    }
    setSearching(true);
    try {
      if (q) {
        const page = await tmdb<PageResponse<Item>>("search/multi", { query: q });
        setResults(
          page.results.filter(
            (it) =>
              (!it.media_type || it.media_type === "movie" || it.media_type === "tv") &&
              isTv(it) === (mode === "tv")
          )
        );
      } else {
        const params: Record<string, string> = {
          sort_by: "popularity.desc",
          include_adult: "false",
        };
        if (genreId !== null) params.with_genres = String(genreId);
        if (y) params[mode === "tv" ? "first_air_date_year" : "primary_release_year"] = y;
        const page = await tmdb<PageResponse<Item>>(`discover/${mode}`, params);
        setResults(page.results);
      }
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, [query, yearFilter, genreId, mode]);

  useEffect(() => {
    if (tab !== "search" || !keyReady) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(runSearch, 450);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, yearFilter, genreId, mode, tab, keyReady, runSearch]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  const handleKeyError = useCallback(function handleKeyError(kind: string) {
    setShowSettings(true);
    showToast(
      kind === "invalid"
        ? serverMode
          ? "The server's TMDB_API_KEY is invalid — fix it in your Vercel environment variables."
          : "Your TMDB key is invalid — please update it."
        : "Add your TMDB key to continue."
    );
  }, [serverMode]);

  function saveSettings() {
    setKey(keyInput);
    setStreamTemplate(tplInput);
    const hasKey = getKey() !== "";
    setKeyReady(hasKey);
    setShowSettings(false);
    setRows({});
    setResults(null);
    showToast("Settings saved");
  }

  if (keyReady === null) {
    return <div className="min-h-screen bg-[#0B0F1A]" />;
  }

  const watchlistItems = watchlist();

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0F1A]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#1B2438] bg-[#0B0F1A]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 md:px-8">
          <button
            onClick={() => setTab("movies")}
            className="mr-3 text-xl font-extrabold tracking-tight"
          >
            <span className="text-[#E50914]">Cine</span>
            <span className="text-white">Deck</span>
          </button>
          {(
            [
              ["movies", "Movies"],
              ["tv", "TV Shows"],
              ["search", "Search"],
              ["watchlist", "Watchlist"],
            ] as [Tab, string][]
          ).map(([t, label]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                tab === t ? "bg-[#E50914] text-white" : "text-[#9AA4B2] hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={() => setShowSettings(true)}
            aria-label="Settings"
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-full text-[#9AA4B2] transition hover:bg-[#1B2438] hover:text-white"
          >
            ⚙
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-0 py-5 md:px-4">
        {!keyReady && (
          <div className="mx-auto mt-10 max-w-md rounded-2xl bg-[#131A2A] p-7 text-center shadow-xl">
            <h1 className="text-2xl font-bold text-white">
              Welcome to <span className="text-[#E50914]">Cine</span>Deck
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#9AA4B2]">
              This app uses The Movie Database (TMDB) for movies &amp; series data.
              Paste your free TMDB API key to continue — you can get one in two
              minutes with a free account at themoviedb.org.
            </p>
            <input
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="TMDB API key (v3)"
              className="mt-5 w-full rounded-lg border border-[#39445C] bg-[#0B0F1A] px-4 py-2.5 text-sm text-white outline-none focus:border-[#E50914]"
            />
            <button
              onClick={() => {
                setKey(keyInput);
                setKeyReady(getKey() !== "");
              }}
              className="mt-3 w-full rounded-lg bg-[#E50914] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c4080f]"
            >
              Save &amp; continue
            </button>
            <a
              href="https://www.themoviedb.org/settings/api"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-block text-xs font-medium text-[#E50914] hover:underline"
            >
              Get a free TMDB key →
            </a>
          </div>
        )}

        {keyReady && (tab === "movies" || tab === "tv") && (
          <div>
            {(tab === "movies" ? MOVIE_ROWS : TV_ROWS).map((row) => {
              const state = rows[row.path] ?? { items: [], loading: true, error: null };
              return (
                <PosterRow
                  key={row.path}
                  title={row.title}
                  items={state.items}
                  loading={state.loading}
                  error={state.error}
                  onOpen={setSelected}
                />
              );
            })}
          </div>
        )}

        {keyReady && tab === "search" && (
          <div className="px-4 md:px-8">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search movies & shows…"
              className="w-full rounded-xl border border-[#39445C] bg-[#131A2A] px-4 py-3 text-sm text-white outline-none focus:border-[#E50914]"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {(["movie", "tv"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    mode === m ? "bg-[#E50914] text-white" : "bg-[#1B2438] text-[#9AA4B2] hover:text-white"
                  }`}
                >
                  {m === "movie" ? "Movies" : "TV Shows"}
                </button>
              ))}
              <input
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))}
                placeholder="Year"
                className="w-24 rounded-full border border-[#39445C] bg-transparent px-4 py-1.5 text-xs text-white outline-none focus:border-[#E50914]"
              />
            </div>
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setGenreId(null)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  genreId === null ? "bg-white text-black" : "bg-[#1B2438] text-[#9AA4B2] hover:text-white"
                }`}
              >
                All genres
              </button>
              {genres.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGenreId(g.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    genreId === g.id ? "bg-white text-black" : "bg-[#1B2438] text-[#9AA4B2] hover:text-white"
                  }`}
                >
                  {g.name}
                </button>
              ))}
            </div>

            <div className="mt-6">
              {searching ? (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="h-[225px] animate-pulse rounded-xl bg-[#131A2A]" />
                  ))}
                </div>
              ) : results === null ? (
                <p className="py-10 text-center text-sm text-[#9AA4B2]">
                  Type a title, or pick a genre / year and hit Search.
                </p>
              ) : results.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#9AA4B2]">No results.</p>
              ) : (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {results.map((it) => (
                    <PosterCard
                      key={`${it.id}-${typeOf(it)}`}
                      item={it}
                      onOpen={setSelected}
                      width="w-full"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {keyReady && tab === "watchlist" && (
          <div className="px-4 md:px-8" key={wlVersion}>
            {watchlistItems.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#9AA4B2]">
                Your watchlist is empty. Tap the bookmark on any title to save it here.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {watchlistItems.map((it) => (
                  <div key={it.id} className="relative">
                    <PosterCard
                      item={it}
                      onOpen={setSelected}
                      width="w-full"
                    />
                    <button
                      onClick={() => {
                        watchlistRemove(it.id);
                        setWlVersion((v) => v + 1);
                      }}
                      aria-label={`Remove ${displayTitle(it)}`}
                      className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-xs text-white transition hover:bg-[#E50914]"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="mt-6 border-t border-[#1B2438] px-4 py-6 text-center md:px-8">
        <p className="text-xs leading-relaxed text-[#9AA4B2]">
          This product uses the TMDB API but is not endorsed or certified by{" "}
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noreferrer"
            className="text-white underline decoration-[#9AA4B2]"
          >
            TMDB
          </a>
          .
        </p>
        <p className="mt-2 text-[11px] text-[#6B7688]">
          Trailers are official YouTube embeds. Stream playback requires a source
          you are licensed to use.
        </p>
      </footer>

      {selected && (
        <DetailModal
          item={selected}
          onClose={() => setSelected(null)}
          onWatchlistChange={() => setWlVersion((v) => v + 1)}
          onKeyError={handleKeyError}
          onOpenItem={(next) => setSelected(next)}
        />
      )}

      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#131A2A] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-white">Settings</h3>
            {serverMode && (
              <p className="mt-2 rounded-lg bg-[#1B2438] px-3 py-2 text-xs leading-relaxed text-[#9AA4B2]">
                This site is using the TMDB key configured on the server
                (TMDB_API_KEY environment variable) — no personal key needed.
                The field below is only a fallback for when the server key is
                removed.
              </p>
            )}
            <label className="mt-4 block text-xs font-semibold text-[#9AA4B2]">
              TMDB API key
            </label>
            <input
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Paste your free key from themoviedb.org"
              className="mt-1.5 w-full rounded-lg border border-[#39445C] bg-[#0B0F1A] px-3 py-2 text-sm text-white outline-none focus:border-[#E50914]"
            />
            <label className="mt-4 block text-xs font-semibold text-[#9AA4B2]">
              Stream source URL template (optional)
            </label>
            <input
              value={tplInput}
              onChange={(e) => setTplInput(e.target.value)}
              placeholder="https://your-cdn.example/{type}/{id}/{season}/{episode}.m3u8"
              className="mt-1.5 w-full rounded-lg border border-[#39445C] bg-[#0B0F1A] px-3 py-2 text-sm text-white outline-none focus:border-[#E50914]"
            />
            <p className="mt-2 text-[11px] leading-relaxed text-[#6B7688]">
              Placeholders: {"{type} {id} {season} {episode}"}. MP4 / HLS streams
              from a source you are licensed to use. Trailers work without it.
            </p>
            <button
              onClick={saveSettings}
              className="mt-5 w-full rounded-lg bg-[#E50914] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c4080f]"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-medium text-black shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
