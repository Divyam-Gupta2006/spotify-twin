import { db } from "./db";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const uniq = (a: string[]) => Array.from(new Set(a.map(norm).filter(Boolean)));
const dice = (a: string[], b: string[]) => {
  const A = uniq(a), B = uniq(b);
  if (!A.length || !B.length) return 0;
  return (2 * A.filter((x) => B.includes(x)).length) / (A.length + B.length);
};
const shared = (a: string[], b: string[]) => {
  const B = uniq(b);
  return Array.from(new Map(a.filter((x) => B.includes(norm(x))).map((x) => [norm(x), x])).values());
};

type P = { age: number | null; starSign: string | null; joinedSpotify: string | null; listensAt: string | null;
  profile: { artists: string[]; genres: string[]; songs: string[] } | null };

// Weights: artists 35, genres 25, songs 15, listening time 10, age proximity 10, other 5
export function compatibility(a: P, b: P) {
  const pa = a.profile, pb = b.profile;
  if (!pa || !pb) return null;
  const same = (x: string | null, y: string | null) => (x && y && norm(x) === norm(y) ? 1 : 0);
  const year = (s: string | null) => s?.match(/\d{4}/)?.[0];
  const ageFit = a.age && b.age ? 1 - Math.min(Math.abs(a.age - b.age), 10) / 10 : 0;
  const other = Math.max(same(a.starSign, b.starSign), year(a.joinedSpotify) && year(a.joinedSpotify) === year(b.joinedSpotify) ? 1 : 0);
  const raw = 0.35 * dice(pa.artists, pb.artists) + 0.25 * dice(pa.genres, pb.genres) + 0.15 * dice(pa.songs, pb.songs)
    + 0.1 * same(a.listensAt, b.listensAt) + 0.1 * ageFit + 0.05 * other;
  return {
    score: Math.round(Math.min(raw * 1.6, 1) * 100), // light boost: small lists rarely overlap fully
    sharedArtists: shared(pa.artists, pb.artists),
    sharedGenres: shared(pa.genres, pb.genres),
    sharedSongs: shared(pa.songs, pb.songs),
  };
}

// Returns null when no real twin exists yet (UI shows "Your twin is yet to be found").
export async function getTwin(code: string) {
  const me = await db.user.findUnique({ where: { code }, include: { profile: true } });
  if (!me) return undefined;
  const others = await db.user.findMany({ where: { id: { not: me.id }, discoverable: true, profile: { isNot: null } }, include: { profile: true } });
  let best: { name: string; instagramId: string | null; score: number; sharedArtists: string[]; sharedGenres: string[]; sharedSongs: string[] } | null = null;
  for (const o of others) {
    const c = compatibility(me, o);
    if (!c) continue;
    const overlap = c.sharedArtists.length + c.sharedSongs.length + c.sharedGenres.length;
    if (overlap > 0 && c.score >= 20 && (!best || c.score > best.score || (c.score === best.score && !best.instagramId && Boolean(o.instagramId)))) {
      best = { name: o.displayName, instagramId: o.instagramId, ...c };
    }
  }
  return { me, twin: best };
}
