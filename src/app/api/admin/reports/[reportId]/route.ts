import { NextResponse } from "next/server";
import { z } from "zod";
import { editAttendanceByAdmin, resolveReport } from "@/lib/services/moderation-service";
import { apiError, readJson, requireAdmin } from "@/lib/server/session";

export async function PATCH(request: Request, context: { params: Promise<{ reportId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { reportId } = await context.params;
    const parsed = z.object({ status: z.enum(["RESOLVED", "DISMISSED"]), confirmed: z.boolean(), note: z.string().trim().max(3000).optional(), waivePenaltyJoinRequestId: z.string().optional(), attendance: z.object({ requestId: z.string(), status: z.enum(["PRESENT", "ABSENT"]) }).optional() }).safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Thông tin xử lý báo cáo không hợp lệ." }, { status: 422 });
    if (parsed.data.attendance) await editAttendanceByAdmin({ requestId: parsed.data.attendance.requestId, adminId: admin.id, attendanceStatus: parsed.data.attendance.status });
    const report = await resolveReport({ reportId, adminId: admin.id, status: parsed.data.status, isViolationConfirmed: parsed.data.confirmed, adminNote: parsed.data.note, waivePenaltyJoinRequestId: parsed.data.waivePenaltyJoinRequestId });
    return NextResponse.json({ report });
  } catch (error) { return apiError(error); }
}
