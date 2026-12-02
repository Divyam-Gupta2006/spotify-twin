import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"] });
export const metadata: Metadata = { title: "Spotify Twin — find the stranger who listens like you", description: "Upload your Wrapped screenshots and meet your music twin." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body className={inter.className}>
      <header className="mx-auto flex max-w-xl items-center gap-2 px-5 py-5 font-extrabold">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-sp text-black">♫</span> Spotify Twin
      </header>
      <main className="mx-auto max-w-xl px-5 pb-16">{children}</main>
      <p className="pb-8 text-center text-xs text-white/40">Not affiliated with Spotify. Screenshots are never stored.</p>
    </body></html>
  );
}
