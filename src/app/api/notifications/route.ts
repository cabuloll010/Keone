import { NextResponse } from "next/server";
import { z } from "zod";
import { getNotifications, markNotificationsRead } from "@/lib/services/profile-service";
import { apiError, readJson, requireUser } from "@/lib/server/session";

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({ notifications: await getNotifications(user.id) });
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const parsed = z.object({ ids: z.array(z.string()).max(30).optional() }).safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Danh sách thông báo không hợp lệ." }, { status: 422 });
    const result = await markNotificationsRead(user.id, parsed.data.ids);
    return NextResponse.json({ updated: result.count });
  } catch (error) { return apiError(error); }
}
