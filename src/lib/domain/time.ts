import { BUSINESS_WINDOWS_MS, type DerivedActivityState } from "./constants";

export const VIETNAM_TIMEZONE = "Asia/Ho_Chi_Minh";

export function formatVietnamDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: VIETNAM_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function deriveActivityState(params: {
  status: string;
  startTime: Date;
  slotsNeeded: number;
  approvedCount: number;
  now?: Date;
}): DerivedActivityState {
  const now = params.now ?? new Date();
  if (params.status === "CANCELLED") {
    return "CANCELLED";
  }

  const msUntilStart = params.startTime.getTime() - now.getTime();
  if (msUntilStart <= 0) {
    return params.approvedCount > 0 ? "COMPLETED" : "ENDED_EMPTY";
  }

  if (params.approvedCount >= params.slotsNeeded) {
    return "FULL";
  }

  if (msUntilStart < BUSINESS_WINDOWS_MS.REGISTRATION_CUTOFF_BEFORE_START) {
    return "REGISTRATION_CLOSED";
  }

  return "OPEN";
}

export function isWithinRegistrationWindow(startTime: Date, now = new Date()): boolean {
  return (
    startTime.getTime() - now.getTime() >=
    BUSINESS_WINDOWS_MS.REGISTRATION_CUTOFF_BEFORE_START
  );
}

export function isWithinAttendanceWindow(startTime: Date, now = new Date()): boolean {
  const elapsed = now.getTime() - startTime.getTime();
  return elapsed >= 0 && elapsed <= BUSINESS_WINDOWS_MS.ATTENDANCE_WINDOW_AFTER_START;
}
