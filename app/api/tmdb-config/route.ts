import { NextResponse } from "next/server";

// Tells the client whether a TMDB key is configured on the server (env var).
// When it is, the client routes all TMDB calls through /api/tmdb/[...path]
// so the key never ships to the browser.

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    hasServerKey: !!process.env.TMDB_API_KEY,
  });
}
