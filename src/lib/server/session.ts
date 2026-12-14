import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { USER_ROLES } from "@/lib/domain/constants";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireUser() {
  const session = await getSession();
  if (!session?.user) {
    throw new HttpError(401, "Bạn cần đăng nhập để tiếp tục.");
  }
  return session.user as typeof session.user & { role?: string; isLocked?: boolean };
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== USER_ROLES.ADMIN) {
    throw new HttpError(403, "Bạn không có quyền truy cập mục này.");
  }
  return user;
}

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}

export function apiError(error: unknown) {
  const status =
    error instanceof HttpError
      ? error.status
      : typeof error === "object" && error && "statusCode" in error
        ? Number((error as { statusCode: number }).statusCode)
        : 400;
  const message = error instanceof Error ? error.message : "Đã có lỗi xảy ra.";
  return NextResponse.json({ error: message }, { status });
}

export async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Dữ liệu gửi lên không hợp lệ.");
  }
}
