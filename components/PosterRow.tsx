"use client";

import {
  displayTitle,
  img,
  isTv,
  rating,
  year,
  type Item,
} from "@/lib/tmdb";

export function PosterCard({
  item,
  onOpen,
  width = "w-[150px]",
  posterHeight = "h-[225px]",
}: {
  item: Item;
  onOpen: (item: Item) => void;
  width?: string;
  posterHeight?: string;
}) {
  const url = img(item.poster_path, "w500");
  return (
    <button
      onClick={() => onOpen(item)}
      className={`${width} shrink-0 text-left transition-transform hover:scale-[1.04] focus:outline-none`}
    >
      <div
        className={`${posterHeight} overflow-hidden rounded-xl bg-[#1B2438] shadow-lg shadow-black/40`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={displayTitle(item)}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl text-[#39445C]">
            🎬
          </div>
        )}
      </div>
      <p className="mt-2 truncate text-sm font-medium text-white">
        {displayTitle(item)}
      </p>
      <p className="mt-0.5 text-xs text-[#9AA4B2]">
        <span className="text-[#F5C518]">★</span> {rating(item.vote_average)}
        {" • "}
        {year(item)}
      </p>
    </button>
  );
}

export default function PosterRow({
  title,
  items,
  loading,
  error,
  onOpen,
}: {
  title: string;
  items: Item[];
  loading: boolean;
  error?: string | null;
  onOpen: (item: Item) => void;
}) {
  return (
    <section className="mb-2">
      <h2 className="mb-3 px-4 text-lg font-bold text-white md:px-8">{title}</h2>
      {loading ? (
        <div className="flex gap-3 overflow-hidden px-4 md:px-8">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="h-[225px] w-[150px] shrink-0 animate-pulse rounded-xl bg-[#131A2A]"
            />
          ))}
        </div>
      ) : error ? (
        <p className="px-4 text-sm text-[#9AA4B2] md:px-8">{error}</p>
      ) : (
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-2 md:px-8">
          {items.map((item) => (
            <PosterCard key={`${item.id}-${isTv(item)}`} item={item} onOpen={onOpen} />
          ))}
        </div>
      )}
    </section>
  );
}
