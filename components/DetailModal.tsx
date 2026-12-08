"use client";

import { useEffect, useState } from "react";
import {
  Details,
  Episode,
  displayTitle,
  img,
  rating,
  resolveStream,
  runtimeText,
  tmdb,
  trailerKey,
  typeOf,
  watchlistAdd,
  watchlistHas,
  year,
  type Item,
} from "@/lib/tmdb";

export default function DetailModal({
  item,
  onClose,
  onWatchlistChange,
  onKeyError,
  onOpenItem,
}: {
  item: Item;
  onClose: () => void;
  onWatchlistChange: () => void;
  onKeyError: (msg: string) => void;
  onOpenItem: (item: Item) => void;
}) {
  const type = typeOf(item);
  const [details, setDetails] = useState<Details | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trailer, setTrailer] = useState<string | null>(null);
  const [season, setSeason] = useState(1);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [inList, setInList] = useState(false);
  const [watchHint, setWatchHint] = useState(false);

  useEffect(() => {
    setInList(watchlistHas(item.id));
    let alive = true;
    setDetails(null);
    setError(null);
    setTrailer(null);
    tmdb<Details>(`${type}/${item.id}`, { append_to_response: "credits,videos,similar" })
      .then((d) => {
        if (!alive) return;
        setDetails(d);
        if (type === "tv" && d.seasons && d.seasons.length > 0) {
          const first = d.seasons.find((s) => s.season_number > 0) ?? d.seasons[0];
          setSeason(first.season_number);
        }
      })
      .catch((e: Error) => {
        if (!alive) return;
        if (e.message === "invalid-key" || e.message === "missing-key") {
          onKeyError(e.message === "invalid-key" ? "invalid" : "missing");
        }
        setError("Couldn't load details. Check your TMDB key or try again.");
      });
    document.body.style.overflow = "hidden";
    return () => {
      alive = false;
      document.body.style.overflow = "";
    };
  }, [item.id, type, onKeyError]);

  useEffect(() => {
    if (type !== "tv") return;
    let alive = true;
    tmdb<{ episodes?: Episode[] }>(`tv/${item.id}/season/${season}`)
      .then((d) => {
        if (alive) setEpisodes(d.episodes ?? []);
      })
      .catch(() => {
        if (alive) setEpisodes([]);
      });
    return () => {
      alive = false;
    };
  }, [item.id, season, type]);

  function toggleWatchlist() {
    if (!details) return;
    watchlistAdd(details);
    setInList(watchlistHas(item.id));
    onWatchlistChange();
  }

  function watchNow() {
    const url = resolveStream(type, item.id);
    if (url) {
      window.open(url, "_blank", "noopener");
    } else {
      setWatchHint(true);
    }
  }

  function playEpisode(ep: Episode) {
    const s = ep.season_number && ep.season_number > 0 ? ep.season_number : season;
    const url = resolveStream(type, item.id, s, ep.episode_number);
    if (url) {
      window.open(url, "_blank", "noopener");
    } else {
      setWatchHint(true);
    }
  }

  const genres = details?.genres?.map((g) => g.name).join(", ");
  const cast = details?.credits?.cast?.slice(0, 12) ?? [];
  const similar = details?.similar?.results?.slice(0, 12) ?? [];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-0 md:p-8" onClick={onClose}>
      <div
        className="mx-auto min-h-full w-full max-w-4xl overflow-hidden rounded-none bg-[#0B0F1A] shadow-2xl md:min-h-0 md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Backdrop hero */}
        <div className="relative">
          <div className="h-56 w-full bg-[#131A2A] md:h-72">
            {img(details?.backdrop_path ?? item.backdrop_path, "w780") && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={img(details?.backdrop_path ?? item.backdrop_path, "w780") as string}
                alt=""
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#0B0F1A]" />
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-lg text-white transition hover:bg-black"
          >
            ✕
          </button>
        </div>

        <div className="px-5 pb-8 md:px-8">
          <div className="-mt-16 flex gap-4 md:-mt-20">
            <div className="h-[150px] w-[100px] shrink-0 overflow-hidden rounded-xl bg-[#1B2438] shadow-xl md:h-[180px] md:w-[120px]">
              {img(details?.poster_path ?? item.poster_path, "w500") && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={img(details?.poster_path ?? item.poster_path, "w500") as string}
                  alt={displayTitle(item)}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1 pt-10 md:pt-16">
              <h2 className="text-xl font-bold text-white md:text-2xl">
                {displayTitle(item)}
              </h2>
              <p className="mt-1 text-sm text-[#9AA4B2]">
                {year(item)}
                {details && runtimeText(details) ? ` • ${runtimeText(details)}` : ""}
                {" • "}
                <span className="text-[#F5C518]">★</span> {rating(details?.vote_average ?? item.vote_average)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => setTrailer(trailerKey(details))}
                  disabled={!details || !trailerKey(details)}
                  className="rounded-lg bg-[#E50914] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#c4080f] disabled:opacity-40"
                >
                  ▶ Trailer
                </button>
                <button
                  onClick={watchNow}
                  className="rounded-lg border border-[#39445C] px-4 py-2 text-sm font-semibold text-white transition hover:border-white"
                >
                  Watch now
                </button>
                <button
                  onClick={toggleWatchlist}
                  disabled={!details}
                  className="rounded-lg border border-[#39445C] px-4 py-2 text-sm font-semibold text-white transition hover:border-white disabled:opacity-40"
                >
                  {inList ? "✓ In watchlist" : "+ Watchlist"}
                </button>
              </div>
              {watchHint && (
                <p className="mt-3 rounded-lg bg-[#1B2438] px-3 py-2 text-xs text-[#9AA4B2]">
                  No stream source configured. Set a URL template in Settings (gear
                  icon) — it must point to streams you are licensed to use. Official
                  trailers work out of the box.
                </p>
              )}
            </div>
          </div>

          {error && <p className="mt-6 text-sm text-[#E50914]">{error}</p>}

          {details && (
            <>
              {genres && <p className="mt-5 text-xs text-[#9AA4B2]">{genres}</p>}
              <p className="mt-3 text-sm leading-relaxed text-white">
                {details.overview || "No overview available."}
              </p>

              {cast.length > 0 && (
                <>
                  <h3 className="mt-7 text-base font-bold text-white">Top Cast</h3>
                  <div className="no-scrollbar mt-3 flex gap-4 overflow-x-auto pb-1">
                    {cast.map((c) => (
                      <div key={c.id} className="w-20 shrink-0 text-center">
                        <div className="h-16 w-16 overflow-hidden rounded-full bg-[#1B2438]">
                          {img(c.profile_path, "w185") && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={img(c.profile_path, "w185") as string}
                              alt={c.name ?? ""}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <p className="mt-1.5 truncate text-[11px] text-white">{c.name}</p>
                        <p className="truncate text-[10px] text-[#9AA4B2]">{c.character}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {type === "tv" && details.seasons && details.seasons.length > 0 && (
                <>
                  <h3 className="mt-7 text-base font-bold text-white">Episodes</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {details.seasons.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => setSeason(s.season_number)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          season === s.season_number
                            ? "bg-[#E50914] text-white"
                            : "bg-[#1B2438] text-[#9AA4B2] hover:text-white"
                        }`}
                      >
                        {s.name || `Season ${s.season_number}`}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 space-y-3">
                    {episodes.length === 0 && (
                      <p className="text-xs text-[#9AA4B2]">Loading episodes…</p>
                    )}
                    {episodes.map((ep) => (
                      <div
                        key={ep.id}
                        className="flex items-center gap-3 rounded-xl bg-[#131A2A] p-3"
                      >
                        <div className="h-[68px] w-[120px] shrink-0 overflow-hidden rounded-lg bg-[#1B2438]">
                          {img(ep.still_path, "w300") && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={img(ep.still_path, "w300") as string}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-white">
                            {ep.episode_number}. {ep.name || `Episode ${ep.episode_number}`}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-[#9AA4B2]">
                            {ep.overview || ""}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#9AA4B2]">
                            {ep.air_date} • <span className="text-[#F5C518]">★</span>{" "}
                            {rating(ep.vote_average)}
                          </p>
                        </div>
                        <button
                          onClick={() => playEpisode(ep)}
                          aria-label={`Play episode ${ep.episode_number}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E50914] text-white transition hover:bg-[#c4080f]"
                        >
                          ▶
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {similar.length > 0 && (
                <>
                  <h3 className="mt-7 text-base font-bold text-white">More Like This</h3>
                  <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
                    {similar.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => onOpenItem(s)}
                        className="w-[110px] shrink-0 text-left"
                        title={displayTitle(s)}
                      >
                        <div className="h-[165px] overflow-hidden rounded-lg bg-[#1B2438]">
                          {img(s.poster_path, "w500") && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={img(s.poster_path, "w500") as string}
                              alt={displayTitle(s)}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <p className="mt-1.5 truncate text-xs text-white">
                          {displayTitle(s)}
                        </p>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {trailer && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setTrailer(null)}
        >
          <div
            className="aspect-video w-full max-w-3xl overflow-hidden rounded-xl bg-black"
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              title="Trailer"
              src={`https://www.youtube-nocookie.com/embed/${trailer}?autoplay=1&rel=0`}
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
          <button
            onClick={() => setTrailer(null)}
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Close trailer"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
