import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminCategories, saveCategory } from "@/lib/services/admin-service";
import { apiError, readJson, requireAdmin } from "@/lib/server/session";

const schema = z.object({ id: z.string().optional(), name: z.string().trim().min(2).max(100), slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(100), isActive: z.boolean().optional() });
export async function GET() {
  try { await requireAdmin(); return NextResponse.json({ categories: await getAdminCategories() }); }
  catch (error) { return apiError(error); }
}
export async function POST(request: Request) {
  try {
    await requireAdmin(); const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Tên và đường dẫn danh mục chưa hợp lệ." }, { status: 422 });
    return NextResponse.json({ category: await saveCategory(parsed.data) }, { status: 201 });
  } catch (error) { return apiError(error); }
}
export async function PATCH(request: Request) {
  try {
    await requireAdmin(); const parsed = schema.extend({ id: z.string().min(1), isActive: z.boolean() }).safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Thông tin danh mục chưa hợp lệ." }, { status: 422 });
    return NextResponse.json({ category: await saveCategory(parsed.data) });
  } catch (error) { return apiError(error); }
}
