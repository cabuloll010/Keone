import { prisma } from "@/lib/prisma";
import { getUserStats } from "./moderation-service";

export async function getProfile(userId: string) {
  const [user, stats, blocks] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, email: true, phoneNumber: true, studentCode: true,
        faculty: true, studyYear: true, role: true, isLocked: true,
        school: { select: { schoolName: true } },
      },
    }),
    getUserStats(userId),
    prisma.block.findMany({
      where: { blockerId: userId },
      include: { blocked: { select: { id: true, name: true, school: { select: { schoolName: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  if (!user) return null;
  return { ...user, ...stats, blocks: blocks.map((block) => ({ ...block.blocked, createdAt: block.createdAt })) };
}

export async function updateProfile(userId: string, input: {
  name?: string; phoneNumber?: string | null; studentCode?: string | null;
  faculty?: string | null; studyYear?: number | null;
}) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name?.trim(),
      phoneNumber: input.phoneNumber?.trim() || null,
      studentCode: input.studentCode?.trim() || null,
      faculty: input.faculty?.trim() || null,
      studyYear: input.studyYear,
    },
    select: { id: true, name: true, email: true, phoneNumber: true, studentCode: true, faculty: true, studyYear: true },
  });
}

export async function getMyActivities(userId: string) {
  const [owned, joined] = await Promise.all([
    prisma.activity.findMany({
      where: { ownerId: userId },
      include: {
        category: { select: { name: true } },
        _count: { select: { joinRequests: { where: { status: "PENDING" } } } },
      },
      orderBy: { startTime: "desc" }, take: 60,
    }),
    prisma.joinRequest.findMany({
      where: { userId },
      include: { activity: { include: { category: { select: { name: true } }, owner: { select: { name: true } } } } },
      orderBy: { requestedAt: "desc" }, take: 60,
    }),
  ]);
  return { owned, joined };
}

export async function getNotifications(userId: string) {
  return prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30 });
}

export async function markNotificationsRead(userId: string, notificationIds?: string[]) {
  return prisma.notification.updateMany({
    where: { userId, isRead: false, ...(notificationIds?.length ? { id: { in: notificationIds } } : {}) },
    data: { isRead: true },
  });
}
