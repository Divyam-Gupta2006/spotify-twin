import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { extractFromImages } from "@/lib/llm";
import { rateLimit, track } from "@/lib/integrations";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!(await rateLimit(req.headers.get("x-forwarded-for") ?? "anon")))
    return NextResponse.json({ error: "Too many tries. Please wait a bit." }, { status: 429 });
  try {
    const files = (await req.formData()).getAll("files").filter((f): f is File => f instanceof File).slice(0, 3);
    if (!files.length) return NextResponse.json({ error: "Add at least one screenshot." }, { status: 400 });
    // Screenshots are processed in memory only and never stored.
    const images = await Promise.all(files.map(async (f) => {
      const buf = await sharp(Buffer.from(await f.arrayBuffer())).rotate().resize({ width: 1000, withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();
      return { mime: "image/jpeg", b64: buf.toString("base64") };
    }));
    track("extract", { count: images.length });
    return NextResponse.json(await extractFromImages(images));
  } catch (err) {
    console.error("Screenshot extraction failed:", err);
    return NextResponse.json({ error: "Couldn't read those screenshots. You can fill the details in manually." }, { status: 500 });
  }
}
