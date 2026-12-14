import { NextResponse } from "next/server";
import { z } from "zod";
import { cancelActivity, getActivityForViewer, updateActivity } from "@/lib/services/activity-service";
import { apiError, getSession, readJson, requireUser } from "@/lib/server/session";

type Context = { params: Promise<{ activityId: string }> };
const updateSchema = z.object({
  categoryId: z.string().min(1).optional(),
  title: z.string().trim().min(5).max(200).optional(),
  description: z.string().trim().min(15).max(5000).optional(),
  startTime: z.string().datetime().optional(),
  area: z.string().trim().min(2).max(200).optional(),
  meetingPoint: z.string().trim().min(2).max(500).optional(),
  slotsNeeded: z.coerce.number().int().min(1).max(100).optional(),
});

export async function GET(_request: Request, context: Context) {
  try {
    const [{ activityId }, session] = await Promise.all([context.params, getSession()]);
    const activity = await getActivityForViewer(activityId, session?.user ? { id: session.user.id, role: (session.user as { role?: string }).role ?? "STUDENT" } : null);
    if (!activity) return NextResponse.json({ error: "Không tìm thấy kèo." }, { status: 404 });
    return NextResponse.json({ activity });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const user = await requireUser();
    const { activityId } = await context.params;
    const result = updateSchema.safeParse(await readJson(request));
    if (!result.success || Object.keys(result.data ?? {}).length === 0) {
      return NextResponse.json({ error: "Thông tin chỉnh sửa không hợp lệ." }, { status: 422 });
    }
    const activity = await updateActivity({
      ...result.data,
      activityId,
      actorId: user.id,
      startTime: result.data.startTime ? new Date(result.data.startTime) : undefined,
    });
    return NextResponse.json({ activity });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const user = await requireUser();
    const { activityId } = await context.params;
    return NextResponse.json(await cancelActivity(activityId, user.id));
  } catch (error) {
    return apiError(error);
  }
}
