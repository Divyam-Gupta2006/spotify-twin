import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function DELETE(_: Request, { params }: { params: { code: string } }) {
  try {
    const code = params.code.trim().toUpperCase();
    if (!code) return NextResponse.json({ error: "Missing code" }, { status: 400 });
    const res = await db.user.deleteMany({ where: { code } });
    if (res.count === 0) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete profile failed:", err);
    return NextResponse.json({ error: "Could not delete profile" }, { status: 500 });
  }
}
