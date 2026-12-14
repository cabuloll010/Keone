import { NextResponse } from "next/server";
import { getAdminUsers } from "@/lib/services/admin-service";
import { apiError, requireAdmin } from "@/lib/server/session";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const q = new URL(request.url).searchParams.get("q") ?? "";
    return NextResponse.json({ users: await getAdminUsers(q) });
  } catch (error) { return apiError(error); }
}
