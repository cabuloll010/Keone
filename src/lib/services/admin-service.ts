import { prisma } from "@/lib/prisma";
import { REPORT_STATUS, USER_ROLES } from "@/lib/domain/constants";
import { BusinessRuleError } from "./activity-service";
import { deriveActivityState } from "@/lib/domain/time";

export async function getAdminOverview() {
  const now = new Date();
  const [students, totalActivities, activityStates, pendingReports, latestReports] = await Promise.all([
    prisma.user.count({ where: { role: USER_ROLES.STUDENT } }),
    prisma.activity.count(),
    prisma.activity.findMany({ where: { isHidden: false }, select: { status: true, startTime: true, slotsNeeded: true, approvedCount: true } }),
    prisma.report.count({ where: { status: REPORT_STATUS.PENDING } }),
    prisma.report.findMany({
      where: { status: REPORT_STATUS.PENDING },
      include: { reporter: { select: { id: true, name: true } }, targetUser: { select: { id: true, name: true } }, activity: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" }, take: 20,
    }),
  ]);
  const states = activityStates.map((activity) => deriveActivityState({ ...activity, now }));
  const openActivities = states.filter((state) => state === "OPEN").length;
  const completedActivities = states.filter((state) => state === "COMPLETED").length;
  return { students, totalActivities, openActivities, completedActivities, pendingReports, latestReports };
}

export async function createReport(input: {
  reporterId: string; targetUserId?: string; activityId?: string;
  category: string; description: string;
}) {
  if (input.targetUserId === input.reporterId) throw new BusinessRuleError("Bạn không thể báo cáo chính mình.");
  if (!input.targetUserId && !input.activityId) throw new BusinessRuleError("Hãy chọn người dùng hoặc kèo cần báo cáo.");
  if (input.activityId) {
    const activity = await prisma.activity.findUnique({ where: { id: input.activityId }, select: { id: true, ownerId: true, startTime: true, status: true } });
    if (!activity) throw new BusinessRuleError("Không tìm thấy kèo.", 404);
    if (!input.targetUserId) input.targetUserId = activity.ownerId;
    if (input.category === "OWNER_NO_SHOW") {
      const participation = await prisma.joinRequest.findFirst({
        where: { activityId: input.activityId, userId: input.reporterId, status: "APPROVED" },
        select: { attendanceMarkedAt: true },
      });
      if (!participation || activity.status === "CANCELLED") throw new BusinessRuleError("Chỉ thành viên đã được duyệt mới có thể báo cáo chủ kèo vắng mặt.", 403);
      const finalizedAt = participation.attendanceMarkedAt ?? new Date(activity.startTime.getTime() + 48 * 60 * 60 * 1000);
      const now = new Date();
      if (now < activity.startTime || now.getTime() - finalizedAt.getTime() > 72 * 60 * 60 * 1000) throw new BusinessRuleError("Đã hết thời hạn báo cáo chủ kèo vắng mặt.");
      const alreadyReported = await prisma.report.count({ where: { activityId: input.activityId, category: "OWNER_NO_SHOW", reporterId: input.reporterId } });
      if (alreadyReported) throw new BusinessRuleError("Bạn đã gửi báo cáo cho kèo này rồi.");
    }
  }
  return prisma.report.create({
    data: { reporterId: input.reporterId, targetUserId: input.targetUserId, activityId: input.activityId, category: input.category, description: input.description.trim() },
  });
}

export async function getAdminUsers(query = "") {
  const term = query.trim();
  return prisma.user.findMany({
    where: term ? { OR: [{ name: { contains: term } }, { email: { contains: term } }] } : {},
    select: { id: true, name: true, email: true, role: true, isLocked: true, lockedAt: true, school: { select: { schoolName: true } }, _count: { select: { ownedActivities: true } } },
    orderBy: { createdAt: "desc" }, take: 100,
  });
}

export async function getAdminCategories() {
  return prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { activities: true } } } });
}

export async function getAdminActivities() {
  return prisma.activity.findMany({
    include: { owner: { select: { name: true } }, category: { select: { name: true } }, _count: { select: { joinRequests: true } } },
    orderBy: { updatedAt: "desc" }, take: 100,
  });
}

export async function saveCategory(input: { id?: string; name: string; slug: string; isActive?: boolean }) {
  if (input.id) return prisma.category.update({ where: { id: input.id }, data: { name: input.name.trim(), slug: input.slug.trim(), isActive: input.isActive } });
  return prisma.category.create({ data: { name: input.name.trim(), slug: input.slug.trim() } });
}
