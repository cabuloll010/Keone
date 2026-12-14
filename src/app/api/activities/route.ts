import { NextResponse } from "next/server";
import { z } from "zod";
import { getActivityFeed, getActiveCategories, createActivity } from "@/lib/services/activity-service";
import { apiError, getSession, readJson, requireUser } from "@/lib/server/session";

const createSchema = z.object({
  categoryId: z.string().min(1),
  title: z.string().trim().min(5).max(200),
  description: z.string().trim().min(15).max(5000),
  startTime: z.string().datetime(),
  area: z.string().trim().min(2).max(200),
  meetingPoint: z.string().trim().min(2).max(500),
  slotsNeeded: z.coerce.number().int().min(1).max(100),
});

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const session = await getSession();
    const day = params.get("date");
    const [activities, categories] = await Promise.all([
      getActivityFeed({
        query: params.get("q") ?? undefined,
        categoryId: params.get("category") ?? undefined,
        area: params.get("area") ?? undefined,
        school: params.get("school") ?? undefined,
        date: day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T00:00:00.000Z`) : undefined,
        viewerId: session?.user.id,
      }),
      getActiveCategories(),
    ]);
    return NextResponse.json({ activities, categories });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const result = createSchema.safeParse(await readJson(request));
    if (!result.success) {
      return NextResponse.json({ error: "Kiểm tra lại các thông tin bắt buộc." }, { status: 422 });
    }
    const activity = await createActivity({
      ...result.data,
      ownerId: user.id,
      startTime: new Date(result.data.startTime),
    });
    return NextResponse.json({ activity }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
