import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HGC.ai — Hip-Hop Generation Console",
  description:
    "Type a lyric, a hook, or a mood. HGC.ai writes you an original hip-hop song in the style of a mainstream artist.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
