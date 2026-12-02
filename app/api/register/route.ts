import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { moderateName, track } from "@/lib/integrations";

const normalizeInstagramId = (raw?: string | null) => {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/[/?#].*$/, "")
    .replace(/^@+/, "")
    .trim();
  return cleaned || null;
};

const schema = z.object({
  displayName: z.string().trim().min(2).max(30),
  instagramId: z.string().max(120).optional().nullable().transform((val, ctx) => {
    const cleaned = normalizeInstagramId(val);
    if (!cleaned) return null;
    if (!/^[a-zA-Z0-9._]{1,30}$/.test(cleaned)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid Instagram ID" });
      return z.NEVER;
    }
    return cleaned;
  }),
  discoverable: z.boolean(),
  city: z.string().max(80).optional(), age: z.number().int().min(10).max(100).nullable().optional(),
  starSign: z.string().max(20).optional(), joinedSpotify: z.string().max(30).optional(), listensAt: z.string().max(30).optional(),
  artists: z.array(z.string().max(80)).max(50), genres: z.array(z.string().max(40)).max(20), songs: z.array(z.string().max(120)).max(50),
});
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () => Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) {
    const hasInstaErr = p.error.issues.some((i) => i.path.includes("instagramId"));
    return NextResponse.json(
      { error: hasInstaErr ? "Please enter a valid Instagram ID (letters, numbers, . or _)." : "Please check your name and details." },
      { status: 400 },
    );
  }
  const d = p.data;
  if (!(await moderateName(d.displayName))) return NextResponse.json({ error: "Please pick a different name." }, { status: 400 });
  const user = await db.user.create({
    data: {
      displayName: d.displayName, instagramId: d.instagramId, code: makeCode(), discoverable: d.discoverable,
      city: d.city, age: d.age ?? null, starSign: d.starSign, joinedSpotify: d.joinedSpotify, listensAt: d.listensAt,
      profile: { create: { artists: d.artists, genres: d.genres, songs: d.songs } },
    },
  });
  track("register");
  return NextResponse.json({ code: user.code });
}
