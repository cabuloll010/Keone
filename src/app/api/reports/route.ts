import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createReport } from "@/lib/services/admin-service";
import { apiError, readJson, requireAdmin, requireUser } from "@/lib/server/session";

export async function GET() {
  try {
    await requireAdmin();
    const reports = await prisma.report.findMany({ include: { reporter: { select: { id: true, name: true } }, targetUser: { select: { id: true, name: true } }, activity: { select: { id: true, title: true } } }, orderBy: { createdAt: "desc" }, take: 100 });
    return NextResponse.json({ reports });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = z.object({ targetUserId: z.string().optional(), activityId: z.string().optional(), category: z.string().trim().min(2).max(64), description: z.string().trim().min(10).max(3000) }).safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Nội dung báo cáo cần ít nhất 10 ký tự." }, { status: 422 });
    const report = await createReport({ ...parsed.data, reporterId: user.id });
    return NextResponse.json({ report }, { status: 201 });
  } catch (error) { return apiError(error); }
}
