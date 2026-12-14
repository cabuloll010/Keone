import { NextResponse } from "next/server";
import { z } from "zod";
import { lockUserAccount, unlockUserAccount } from "@/lib/services/moderation-service";
import { apiError, readJson, requireAdmin } from "@/lib/server/session";

export async function PATCH(request: Request, context: { params: Promise<{ userId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { userId } = await context.params;
    const parsed = z.object({ locked: z.boolean(), reason: z.string().trim().max(500).optional() }).safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Thao tác không hợp lệ." }, { status: 422 });
    if (userId === admin.id && parsed.data.locked) return NextResponse.json({ error: "Bạn không thể tự khóa tài khoản quản trị." }, { status: 400 });
    const result = parsed.data.locked
      ? await lockUserAccount({ targetUserId: userId, adminId: admin.id, reason: parsed.data.reason })
      : await unlockUserAccount({ targetUserId: userId, adminId: admin.id });
    return NextResponse.json({ result });
  } catch (error) { return apiError(error); }
}
