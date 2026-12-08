// ---------------------------------------------------------------------------
// CineDeck web — TMDB data layer (browser-side).
// The visitor's own free TMDB API key is stored in localStorage; every request
// goes straight from the browser to api.themoviedb.org.
// ---------------------------------------------------------------------------

const BASE = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";

export type Item = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  overview?: string;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
};

export type Genre = { id: number; name: string };

export type Video = {
  key: string;
  name?: string;
  site?: string;
  type?: string;
  official?: boolean;
};

export type CastMember = {
  id: number;
  name?: string;
  character?: string;
  job?: string;
  profile_path?: string | null;
};

export type Season = {
  id: number;
  name?: string;
  season_number: number;
  episode_count?: number;
  air_date?: string;
  poster_path?: string | null;
  overview?: string;
};

export type Episode = {
  id: number;
  name?: string;
  episode_number: number;
  season_number?: number;
  overview?: string;
  still_path?: string | null;
  air_date?: string;
  vote_average?: number;
  runtime?: number;
};

export type Details = Item & {
  tagline?: string;
  status?: string;
  runtime?: number;
  episode_run_time?: number[];
  genres?: Genre[];
  videos?: { results: Video[] };
  credits?: { cast: CastMember[] };
  similar?: { results: Item[] };
  seasons?: Season[];
};

export type PageResponse<T> = {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
};

export type SeasonDetail = {
  name?: string;
  season_number?: number;
  episodes?: Episode[];
};

// ---- Data mode: server key proxy vs visitor key ---------------------------
// - Server mode: TMDB_API_KEY env var is set on the host (Vercel) and all
//   requests go through /api/tmdb/[...path], keeping the key private.
// - Visitor mode: no server key — each visitor pastes their own free TMDB key,
//   stored in localStorage, and requests go directly to api.themoviedb.org.

let mode: { proxy: boolean } | null = null;
let modePromise: Promise<{ proxy: boolean }> | null = null;

export function detectMode(): Promise<{ proxy: boolean }> {
  if (mode) return Promise.resolve(mode);
  if (!modePromise) {
    modePromise = fetch("/api/tmdb-config")
      .then((r) => r.json())
      .then((d: { hasServerKey?: boolean }) => {
        mode = { proxy: !!d.hasServerKey };
        return mode;
      })
      .catch(() => {
        mode = { proxy: false };
        return mode;
      });
  }
  return modePromise;
}

export async function hasServerKey(): Promise<boolean> {
  return (await detectMode()).proxy;
}

// ---- API key -------------------------------------------------------------

export function getKey(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("cinedeck.tmdb.key") ?? "";
}

export function setKey(key: string): void {
  window.localStorage.setItem("cinedeck.tmdb.key", key.trim());
}

// ---- Core fetcher --------------------------------------------------------

export class TmdbError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

export async function tmdb<T>(
  path: string,
  params: Record<string, string> = {}
): Promise<T> {
  const m = await detectMode();
  const url = m.proxy
    ? new URL(`/api/tmdb/${path}`, window.location.origin)
    : new URL(`${BASE}/${path}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  if (!m.proxy) {
    const key = getKey();
    if (!key) throw new TmdbError("missing-key");
    url.searchParams.set("api_key", key);
    url.searchParams.set("language", "en-US");
  }
  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new TmdbError(res.status === 401 ? "invalid-key" : `tmdb-${res.status}`);
  }
  return (await res.json()) as T;
}

// ---- Field helpers (movie vs tv) ------------------------------------------

export function displayTitle(item: Item): string {
  return item.title || item.name || "Untitled";
}

export function displayDate(item: Item): string {
  return item.release_date || item.first_air_date || "";
}

export function year(item: Item): string {
  return displayDate(item).slice(0, 4);
}

export function isTv(item: Item): boolean {
  if (item.media_type) return item.media_type === "tv";
  return !item.title && !!item.name;
}

export function typeOf(item: Item): "tv" | "movie" {
  return isTv(item) ? "tv" : "movie";
}

export function img(
  path?: string | null,
  size: "w500" | "w780" | "w300" | "w185" = "w500"
): string | null {
  return path ? `${IMG}/${size}${path}` : null;
}

export function rating(v?: number): string {
  return (v ?? 0).toFixed(1);
}

export function trailerKey(details?: Details | null): string | null {
  const results = details?.videos?.results ?? [];
  const yt = results.filter((v) => v.site === "YouTube" && v.key);
  return (
    yt.find((v) => v.type === "Trailer" && v.official)?.key ??
    yt.find((v) => v.type === "Trailer")?.key ??
    yt[0]?.key ??
    null
  );
}

export function runtimeText(details: Details): string {
  const mins =
    details.runtime && details.runtime > 0
      ? details.runtime
      : details.episode_run_time && details.episode_run_time.length > 0
        ? details.episode_run_time[0]
        : 0;
  return mins > 0 ? `${mins} min` : "";
}

// ---- Watchlist (localStorage) ----------------------------------------------

const WL_KEY = "cinedeck.watchlist";

export function watchlist(): Item[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(WL_KEY);
    const parsed = raw ? (JSON.parse(raw) as Item[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function watchlistHas(id: number): boolean {
  return watchlist().some((i) => i.id === id);
}

/** Adds the item to the watchlist (dedup by id). */
export function watchlistAdd(item: Item): void {
  const items = watchlist().filter((i) => i.id !== item.id);
  items.unshift(item);
  window.localStorage.setItem(WL_KEY, JSON.stringify(items));
}

export function watchlistRemove(id: number): void {
  const items = watchlist().filter((i) => i.id !== id);
  window.localStorage.setItem(WL_KEY, JSON.stringify(items));
}

// ---- Optional stream-source template (same idea as the Android app) ---------

export function getStreamTemplate(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("cinedeck.streamTemplate") ?? "";
}

export function setStreamTemplate(t: string): void {
  window.localStorage.setItem("cinedeck.streamTemplate", t.trim());
}

export function resolveStream(
  type: string,
  id: number,
  season = 0,
  episode = 0
): string | null {
  const tpl = getStreamTemplate();
  if (!tpl) return null;
  return tpl
    .replaceAll("{type}", type)
    .replaceAll("{id}", String(id))
    .replaceAll("{season}", String(season))
    .replaceAll("{episode}", String(episode));
}
