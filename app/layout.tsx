import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#0B0F1A",
};

export const metadata: Metadata = {
  title: "CineDeck — Movies & Series",
  description:
    "Browse movies and TV series: trending, popular, top rated, search with genre and year filters, watchlists, official trailers. Powered by TMDB.",
  openGraph: {
    title: "CineDeck — Movies & Series",
    description:
      "Trending movies & series, instant search with genre and year filters, watchlist and official trailers. Powered by TMDB.",
    type: "website",
    siteName: "CineDeck",
  },
  twitter: {
    card: "summary",
    title: "CineDeck — Movies & Series",
    description:
      "Trending movies & series, instant search with genre and year filters, watchlist and official trailers. Powered by TMDB.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
