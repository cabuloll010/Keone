import { prisma } from "@/lib/prisma";
import {
  ACTIVITY_STATUS,
  BUSINESS_WINDOWS_MS,
  JOIN_REQUEST_STATUS,
  USER_ROLES,
} from "@/lib/domain/constants";
import { deriveActivityState } from "@/lib/domain/time";

export class BusinessRuleError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = "BusinessRuleError";
  }
}

export async function getActivityFeed(input: {
  query?: string;
  categoryId?: string;
  area?: string;
  school?: string;
  date?: Date;
  viewerId?: string;
  limit?: number;
}) {
  const blockedOwnerIds = input.viewerId
    ? await prisma.block.findMany({
        where: { OR: [{ blockerId: input.viewerId }, { blockedId: input.viewerId }] },
        select: { blockerId: true, blockedId: true },
      })
    : [];
  const hiddenOwnerIds = blockedOwnerIds.map((block) =>
    block.blockerId === input.viewerId ? block.blockedId : block.blockerId
  );
  const query = input.query?.trim();
  const dayStart = input.date
    ? new Date(Date.UTC(input.date.getUTCFullYear(), input.date.getUTCMonth(), input.date.getUTCDate()))
    : undefined;
  const dayEnd = dayStart ? new Date(dayStart.getTime() + 24 * 60 * 60 * 1000) : undefined;

  const activities = await prisma.activity.findMany({
    where: {
      status: ACTIVITY_STATUS.OPEN,
      isHidden: false,
      startTime: { gt: new Date(), ...(dayStart && dayEnd ? { gte: dayStart, lt: dayEnd } : {}) },
      ...(hiddenOwnerIds.length ? { ownerId: { notIn: hiddenOwnerIds } } : {}),
      ...(input.categoryId ? { categoryId: input.categoryId } : {}),
      ...(input.area?.trim() ? { area: { contains: input.area.trim() } } : {}),
      ...(input.school?.trim() ? { owner: { school: { schoolName: { contains: input.school.trim() } } } } : {}),
      ...(query
        ? { OR: [{ title: { contains: query } }, { description: { contains: query } }, { area: { contains: query } }] }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      owner: { select: { id: true, name: true, school: { select: { schoolName: true } } } },
    },
    orderBy: [{ startTime: "asc" }, { createdAt: "desc" }],
    take: Math.min(Math.max(input.limit ?? 36, 1), 60),
  });

  return activities.map((activity) => ({
    ...activity,
    remainingSlots: Math.max(0, activity.slotsNeeded - activity.approvedCount),
    state: deriveActivityState(activity),
  }));
}

export async function getActiveCategories() {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
}

export async function createActivity(input: {
  ownerId: string;
  categoryId: string;
  title: string;
  description: string;
  startTime: Date;
  area: string;
  meetingPoint: string;
  slotsNeeded: number;
}) {
  if (!Number.isInteger(input.slotsNeeded) || input.slotsNeeded < 1) {
    throw new BusinessRuleError("Số người cần tối thiểu là 1.");
  }

  const now = new Date();
  if (
    input.startTime.getTime() - now.getTime() <
    BUSINESS_WINDOWS_MS.MIN_ACTIVITY_LEAD_TIME
  ) {
    throw new BusinessRuleError(
      "Giờ hẹn phải sau thời điểm tạo ít nhất 3 tiếng."
    );
  }

  const [owner, category] = await Promise.all([
    prisma.user.findUnique({
      where: { id: input.ownerId },
      select: { id: true, isLocked: true },
    }),
    prisma.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true, isActive: true },
    }),
  ]);

  if (!owner || owner.isLocked) {
    throw new BusinessRuleError("Tài khoản không hợp lệ hoặc đã bị khóa.", 403);
  }
  if (!category || !category.isActive) {
    throw new BusinessRuleError("Danh mục không tồn tại hoặc đã ngừng hoạt động.");
  }

  return prisma.activity.create({
    data: {
      ownerId: input.ownerId,
      categoryId: input.categoryId,
      title: input.title.trim(),
      description: input.description.trim(),
      startTime: input.startTime,
      area: input.area.trim(),
      meetingPoint: input.meetingPoint.trim(),
      slotsNeeded: input.slotsNeeded,
      approvedCount: 0,
      status: ACTIVITY_STATUS.OPEN,
    },
  });
}

export async function updateActivity(input: {
  activityId: string;
  actorId: string;
  categoryId?: string;
  title?: string;
  description?: string;
  startTime?: Date;
  area?: string;
  meetingPoint?: string;
  slotsNeeded?: number;
}) {
  const activity = await prisma.activity.findUnique({
    where: { id: input.activityId },
  });

  if (!activity) {
    throw new BusinessRuleError("Không tìm thấy kèo.", 404);
  }
  if (activity.ownerId !== input.actorId) {
    throw new BusinessRuleError("Bạn không có quyền sửa kèo này.", 403);
  }
  if (activity.status !== ACTIVITY_STATUS.OPEN || activity.isHidden) {
    throw new BusinessRuleError("Không thể sửa kèo đã hủy hoặc bị ẩn.");
  }

  const now = new Date();
  if (activity.startTime.getTime() <= now.getTime()) {
    throw new BusinessRuleError("Chỉ có thể sửa kèo trước giờ hẹn.");
  }

  if (
    input.slotsNeeded !== undefined &&
    (!Number.isInteger(input.slotsNeeded) ||
      input.slotsNeeded < Math.max(1, activity.approvedCount))
  ) {
    throw new BusinessRuleError(
      "Số chỗ không thể nhỏ hơn 1 hoặc nhỏ hơn số người đã duyệt."
    );
  }

  if (input.categoryId) {
    const category = await prisma.category.findFirst({ where: { id: input.categoryId, isActive: true }, select: { id: true } });
    if (!category) throw new BusinessRuleError("Danh mục không tồn tại hoặc đã ngừng hoạt động.");
  }

  if (activity.approvedCount > 0) {
    const restrictedChanged =
      (input.startTime !== undefined &&
        input.startTime.getTime() !== activity.startTime.getTime()) ||
      (input.area !== undefined && input.area.trim() !== activity.area) ||
      (input.meetingPoint !== undefined &&
        input.meetingPoint.trim() !== activity.meetingPoint) ||
      (input.categoryId !== undefined && input.categoryId !== activity.categoryId);

    if (restrictedChanged) {
      throw new BusinessRuleError(
        "Đã có người được duyệt nên không thể đổi giờ, khu vực, điểm hẹn hoặc danh mục."
      );
    }
  } else if (
    input.startTime !== undefined &&
    input.startTime.getTime() - now.getTime() <
      BUSINESS_WINDOWS_MS.MIN_ACTIVITY_LEAD_TIME
  ) {
    throw new BusinessRuleError(
      "Giờ hẹn mới phải cách hiện tại ít nhất 3 tiếng."
    );
  }

  const updated = await prisma.activity.updateMany({
    where: { id: activity.id, ownerId: input.actorId, version: activity.version, status: ACTIVITY_STATUS.OPEN, isHidden: false },
    data: {
      title: input.title?.trim(),
      description: input.description?.trim(),
      categoryId: input.categoryId,
      startTime: input.startTime,
      area: input.area?.trim(),
      meetingPoint: input.meetingPoint?.trim(),
      slotsNeeded: input.slotsNeeded,
      version: { increment: 1 },
    },
  });
  if (!updated.count) throw new BusinessRuleError("Kèo vừa thay đổi. Tải lại trang rồi thử lại.", 409);
  return prisma.activity.findUniqueOrThrow({ where: { id: activity.id } });
}

export async function cancelActivity(activityId: string, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const activity = await tx.activity.findUnique({
      where: { id: activityId },
      include: {
        joinRequests: {
          where: {
            status: {
              in: [JOIN_REQUEST_STATUS.PENDING, JOIN_REQUEST_STATUS.APPROVED],
            },
          },
          select: { id: true, userId: true, status: true },
        },
      },
    });

    if (!activity) {
      throw new BusinessRuleError("Không tìm thấy kèo.", 404);
    }
    if (activity.ownerId !== actorId) {
      throw new BusinessRuleError("Bạn không có quyền hủy kèo này.", 403);
    }
    if (activity.status === ACTIVITY_STATUS.CANCELLED) {
      throw new BusinessRuleError("Kèo đã được hủy trước đó.");
    }

    const now = new Date();
    if (activity.startTime.getTime() <= now.getTime()) {
      throw new BusinessRuleError("Chỉ có thể hủy kèo trước giờ hẹn.");
    }

    const updated = await tx.activity.updateMany({
      where: {
        id: activity.id,
        version: activity.version,
        status: ACTIVITY_STATUS.OPEN,
      },
      data: {
        status: ACTIVITY_STATUS.CANCELLED,
        cancelledAt: now,
        cancelledById: actorId,
        version: { increment: 1 },
      },
    });

    if (updated.count === 0) {
      throw new BusinessRuleError(
        "Dữ liệu kèo vừa thay đổi, vui lòng thử lại.",
        409
      );
    }

    // Cancel pending requests; keep APPROVED requests for history
    await tx.joinRequest.updateMany({
      where: {
        activityId: activity.id,
        status: JOIN_REQUEST_STATUS.PENDING,
      },
      data: {
        status: JOIN_REQUEST_STATUS.CANCELLED,
      },
    });

    const notifyUserIds = Array.from(
      new Set(activity.joinRequests.map((r) => r.userId))
    );
    if (notifyUserIds.length > 0) {
      await tx.notification.createMany({
        data: notifyUserIds.map((userId) => ({
          userId,
          message: `Kèo "${activity.title}" đã bị chủ kèo hủy.`,
          link: `/activities/${activity.id}`,
        })),
      });
    }

    return { cancelled: true };
  });
}

export async function getActivityForViewer(
  activityId: string,
  viewer?: { id: string; role: string } | null
) {
  const activity = await prisma.activity.findUnique({
    where: { id: activityId },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          phoneNumber: true,
          faculty: true,
          studyYear: true,
          school: { select: { schoolName: true } },
        },
      },
      joinRequests: {
        where: viewer?.id ? { userId: viewer.id } : { id: "__none__" },
        select: { id: true, status: true, requestedAt: true, reviewedAt: true },
      },
    },
  });

  if (!activity) {
    return null;
  }

  const isAdmin = viewer?.role === USER_ROLES.ADMIN;
  if (activity.isHidden && !isAdmin && viewer?.id !== activity.ownerId) {
    return null;
  }

  if (viewer?.id && viewer.id !== activity.ownerId && !isAdmin) {
    const blocked = await prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: viewer.id, blockedId: activity.ownerId },
          { blockerId: activity.ownerId, blockedId: viewer.id },
        ],
      },
    });
    if (blocked) {
      return null;
    }
  }

  const viewerRequest = activity.joinRequests[0] ?? null;
  const isOwner = viewer?.id === activity.ownerId;
  const isApproved = viewerRequest?.status === JOIN_REQUEST_STATUS.APPROVED;
  const canViewPrivateDetails = Boolean(isOwner || isApproved || isAdmin);

  return {
    id: activity.id,
    title: activity.title,
    description: activity.description,
    startTime: activity.startTime,
    area: activity.area,
    meetingPoint: canViewPrivateDetails ? activity.meetingPoint : null,
    slotsNeeded: activity.slotsNeeded,
    approvedCount: activity.approvedCount,
    status: activity.status,
    isHidden: activity.isHidden,
    createdAt: activity.createdAt,
    category: activity.category,
    owner: {
      id: activity.owner.id,
      name: activity.owner.name,
      faculty: activity.owner.faculty,
      studyYear: activity.owner.studyYear,
      schoolName: activity.owner.school?.schoolName ?? null,
      contact: canViewPrivateDetails
        ? activity.owner.phoneNumber || activity.owner.email
        : null,
    },
    viewerRequest,
  };
}
