import { NextResponse } from "next/server";
import { getAdminOverview } from "@/lib/services/admin-service";
import { apiError, requireAdmin } from "@/lib/server/session";

export async function GET() {
  try { await requireAdmin(); return NextResponse.json(await getAdminOverview()); }
  catch (error) { return apiError(error); }
}
