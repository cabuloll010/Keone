import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { blockUser, unblockUser } from "@/lib/services/moderation-service";
import { apiError, readJson, requireUser } from "@/lib/server/session";

export async function GET() {
  try {
    const user = await requireUser();
    const blocks = await prisma.block.findMany({ where: { blockerId: user.id }, include: { blocked: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ blocks: blocks.map(({ blocked, createdAt }) => ({ ...blocked, createdAt })) });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = z.object({ userId: z.string().min(1) }).safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Không tìm thấy người dùng." }, { status: 422 });
    return NextResponse.json({ block: await blockUser(user.id, parsed.data.userId) }, { status: 201 });
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    const parsed = z.object({ userId: z.string().min(1) }).safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Không tìm thấy người dùng." }, { status: 422 });
    return NextResponse.json({ removed: (await unblockUser(user.id, parsed.data.userId)).count > 0 });
  } catch (error) { return apiError(error); }
}
