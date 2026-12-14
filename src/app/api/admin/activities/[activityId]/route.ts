import { NextResponse } from "next/server";
import { z } from "zod";
import { hideActivityByAdmin, restoreActivityByAdmin } from "@/lib/services/moderation-service";
import { apiError, readJson, requireAdmin } from "@/lib/server/session";

export async function PATCH(request: Request, context: { params: Promise<{ activityId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { activityId } = await context.params;
    const parsed = z.object({ hidden: z.boolean(), reason: z.string().trim().max(500).optional() }).safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Thao tác không hợp lệ." }, { status: 422 });
    const activity = parsed.data.hidden
      ? await hideActivityByAdmin({ activityId, adminId: admin.id, reason: parsed.data.reason })
      : await restoreActivityByAdmin({ activityId, adminId: admin.id });
    return NextResponse.json({ activity });
  } catch (error) { return apiError(error); }
}
