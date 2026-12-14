export const USER_ROLES = {
  STUDENT: "STUDENT",
  ADMIN: "ADMIN",
} as const;
export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const ACTIVITY_STATUS = {
  OPEN: "OPEN",
  CANCELLED: "CANCELLED",
} as const;
export type ActivityStatus = (typeof ACTIVITY_STATUS)[keyof typeof ACTIVITY_STATUS];

export const JOIN_REQUEST_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  WITHDRAWN: "WITHDRAWN",
  REMOVED: "REMOVED",
  CANCELLED: "CANCELLED",
} as const;
export type JoinRequestStatus =
  (typeof JOIN_REQUEST_STATUS)[keyof typeof JOIN_REQUEST_STATUS];

export const ATTENDANCE_STATUS = {
  UNMARKED: "UNMARKED",
  PRESENT: "PRESENT",
  ABSENT: "ABSENT",
} as const;
export type AttendanceStatus =
  (typeof ATTENDANCE_STATUS)[keyof typeof ATTENDANCE_STATUS];

export const REPORT_STATUS = {
  PENDING: "PENDING",
  RESOLVED: "RESOLVED",
  DISMISSED: "DISMISSED",
} as const;
export type ReportStatus = (typeof REPORT_STATUS)[keyof typeof REPORT_STATUS];

export type DerivedActivityState =
  | "OPEN"
  | "REGISTRATION_CLOSED"
  | "FULL"
  | "COMPLETED"
  | "ENDED_EMPTY"
  | "CANCELLED";

export const BUSINESS_WINDOWS_MS = {
  MIN_ACTIVITY_LEAD_TIME: 3 * 60 * 60 * 1000, // 3 hours
  REGISTRATION_CUTOFF_BEFORE_START: 2 * 60 * 60 * 1000, // 2 hours
  WITHDRAW_GRACE_AFTER_APPROVAL: 15 * 60 * 1000, // 15 minutes
  ATTENDANCE_WINDOW_AFTER_START: 48 * 60 * 60 * 1000, // 48 hours
  ABSENCE_REPORT_WINDOW_AFTER_ATTENDANCE: 72 * 60 * 60 * 1000, // 72 hours
} as const;
