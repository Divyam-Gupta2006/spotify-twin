import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function DELETE(_: Request, { params }: { params: { code: string } }) {
  await db.user.deleteMany({ where: { code: params.code.toUpperCase() } });
  return NextResponse.json({ ok: true });
}
