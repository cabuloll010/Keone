import { NextResponse } from "next/server";
import { z } from "zod";
import { getProfile, updateProfile } from "@/lib/services/profile-service";
import { apiError, readJson, requireUser } from "@/lib/server/session";

const schema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phoneNumber: z.string().trim().max(32).nullable().optional(),
  studentCode: z.string().trim().max(64).nullable().optional(),
  faculty: z.string().trim().max(150).nullable().optional(),
  studyYear: z.union([z.coerce.number().int().min(1).max(8), z.null()]).optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const profile = await getProfile(user.id);
    return NextResponse.json({ profile });
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success || !Object.keys(parsed.data ?? {}).length) {
      return NextResponse.json({ error: "Thông tin hồ sơ không hợp lệ." }, { status: 422 });
    }
    const profile = await updateProfile(user.id, parsed.data);
    return NextResponse.json({ profile });
  } catch (error) { return apiError(error); }
}
