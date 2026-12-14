import { NextResponse } from "next/server";
import { requestToJoin } from "@/lib/services/join-request-service";
import { apiError, requireUser } from "@/lib/server/session";

export async function POST(_request: Request, context: { params: Promise<{ activityId: string }> }) {
  try {
    const user = await requireUser();
    const { activityId } = await context.params;
    const joinRequest = await requestToJoin(activityId, user.id);
    return NextResponse.json({ joinRequest }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
