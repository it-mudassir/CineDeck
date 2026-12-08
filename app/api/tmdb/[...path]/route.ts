import { NextRequest, NextResponse } from "next/server";

// Server-side proxy for the TMDB API. When TMDB_API_KEY is set as an
// environment variable (e.g. in Vercel), every TMDB request flows through
// here and the key stays private — it is never included in client bundles.
// When the env var is absent the client falls back to the visitor's own key.

export const dynamic = "force-dynamic";

const TMDB_BASE = "https://api.themoviedb.org/3";

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "no-server-key" }, { status: 401 });
  }

  const { path } = await ctx.params;
  const upstream = new URL(`${TMDB_BASE}/${path.join("/")}`);

  // forward query params, but never pass a client-supplied api_key upstream
  req.nextUrl.searchParams.forEach((value, k) => {
    if (k.toLowerCase() !== "api_key") upstream.searchParams.set(k, value);
  });
  upstream.searchParams.set("api_key", key);
  upstream.searchParams.set("language", upstream.searchParams.get("language") ?? "en-US");

  const res = await fetch(upstream.toString(), {
    headers: { accept: "application/json" },
  });

  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    },
  });
}
