import { NextResponse } from "next/server";
import { z } from "zod";
import { markAttendance, approveJoinRequest, rejectJoinRequest, removeApprovedParticipant, withdrawJoinRequest } from "@/lib/services/join-request-service";
import { apiError, readJson, requireUser } from "@/lib/server/session";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("reject") }),
  z.object({ action: z.literal("withdraw") }),
  z.object({ action: z.literal("remove") }),
  z.object({ action: z.literal("attendance"), status: z.enum(["PRESENT", "ABSENT"]) }),
]);

export async function PATCH(request: Request, context: { params: Promise<{ requestId: string }> }) {
  try {
    const user = await requireUser();
    const { requestId } = await context.params;
    const parsed = actionSchema.safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ error: "Thao tác không hợp lệ." }, { status: 422 });
    const input = parsed.data;
    const result = input.action === "approve"
      ? await approveJoinRequest(requestId, user.id)
      : input.action === "reject"
        ? await rejectJoinRequest(requestId, user.id)
        : input.action === "withdraw"
          ? await withdrawJoinRequest(requestId, user.id)
          : input.action === "remove"
            ? await removeApprovedParticipant(requestId, user.id)
            : await markAttendance({ requestId, actorId: user.id, attendanceStatus: input.status });
    return NextResponse.json({ result });
  } catch (error) {
    return apiError(error);
  }
}
