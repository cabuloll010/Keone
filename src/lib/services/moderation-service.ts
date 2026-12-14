import { prisma } from "@/lib/prisma";
import {
  ACTIVITY_STATUS,
  ATTENDANCE_STATUS,
  BUSINESS_WINDOWS_MS,
  JOIN_REQUEST_STATUS,
  REPORT_STATUS,
  USER_ROLES,
} from "@/lib/domain/constants";
import { BusinessRuleError } from "./activity-service";

export async function blockUser(blockerId: string, blockedId: string) {
  if (blockerId === blockedId) {
    throw new BusinessRuleError("Không thể tự chặn chính mình.");
  }

  const target = await prisma.user.findUnique({
    where: { id: blockedId },
    select: { id: true, role: true },
  });
  if (!target) {
    throw new BusinessRuleError("Không tìm thấy người dùng.", 404);
  }
  if (target.role === USER_ROLES.ADMIN) {
    throw new BusinessRuleError("Không thể chặn quản trị viên.");
  }

  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const existing = await tx.block.findUnique({
      where: { blockerId_blockedId: { blockerId, blockedId } },
    });
    if (existing) {
      return existing;
    }

    const block = await tx.block.create({
      data: { blockerId, blockedId },
    });

    // Cancel pending requests between the two users on upcoming activities
    const pendingRequests = await tx.joinRequest.findMany({
      where: {
        status: JOIN_REQUEST_STATUS.PENDING,
        activity: { startTime: { gt: now }, status: ACTIVITY_STATUS.OPEN },
        OR: [
          { userId: blockedId, activity: { ownerId: blockerId } },
          { userId: blockerId, activity: { ownerId: blockedId } },
        ],
      },
      select: { id: true, userId: true, activity: { select: { id: true, title: true, ownerId: true } } },
    });
    await tx.joinRequest.updateMany({
      where: { id: { in: pendingRequests.map((request) => request.id) } },
      data: { status: JOIN_REQUEST_STATUS.CANCELLED },
    });
    for (const request of pendingRequests) {
      const recipient = request.userId === blockerId ? request.activity.ownerId : request.userId;
      await tx.notification.create({ data: { userId: recipient, message: `Yêu cầu tham gia kèo "${request.activity.title}" đã được đóng.`, link: `/activities/${request.activity.id}` } });
    }

    // Owner blocks approved participant -> REMOVED
    const ownerApproved = await tx.joinRequest.findMany({
      where: {
        userId: blockedId,
        status: JOIN_REQUEST_STATUS.APPROVED,
        activity: {
          ownerId: blockerId,
          startTime: { gt: now },
          status: ACTIVITY_STATUS.OPEN,
        },
      },
      select: { id: true, activityId: true },
    });

    for (const req of ownerApproved) {
      await tx.joinRequest.update({
        where: { id: req.id },
        data: { status: JOIN_REQUEST_STATUS.REMOVED },
      });
      await tx.activity.update({
        where: { id: req.activityId },
        data: {
          approvedCount: { decrement: 1 },
          version: { increment: 1 },
        },
      });
      await tx.notification.create({ data: { userId: blockedId, message: "Bạn đã được mời ra khỏi một kèo do chủ kèo chặn tài khoản.", link: `/activities/${req.activityId}` } });
    }

    // Participant blocks owner -> WITHDRAWN
    const participantApproved = await tx.joinRequest.findMany({
      where: {
        userId: blockerId,
        status: JOIN_REQUEST_STATUS.APPROVED,
        activity: {
          ownerId: blockedId,
          startTime: { gt: now },
          status: ACTIVITY_STATUS.OPEN,
        },
      },
      select: { id: true, activityId: true },
    });

    for (const req of participantApproved) {
      await tx.joinRequest.update({
        where: { id: req.id },
        data: {
          status: JOIN_REQUEST_STATUS.WITHDRAWN,
          withdrawnAt: now,
        },
      });
      await tx.activity.update({
        where: { id: req.activityId },
        data: {
          approvedCount: { decrement: 1 },
          version: { increment: 1 },
        },
      });
      const activity = await tx.activity.findUnique({ where: { id: req.activityId }, select: { title: true } });
      if (activity) await tx.notification.create({ data: { userId: blockedId, message: `Một thành viên đã rút khỏi kèo "${activity.title}".`, link: `/activities/${req.activityId}/manage` } });
    }

    return block;
  });
}

export async function unblockUser(blockerId: string, blockedId: string) {
  return prisma.block.deleteMany({ where: { blockerId, blockedId } });
}

export async function lockUserAccount(input: {
  targetUserId: string;
  adminId: string;
  reason?: string;
}) {
  const admin = await prisma.user.findUnique({
    where: { id: input.adminId },
    select: { role: true },
  });
  if (admin?.role !== USER_ROLES.ADMIN) {
    throw new BusinessRuleError("Chỉ quản trị viên mới có quyền khóa tài khoản.", 403);
  }

  const now = new Date();

  return prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: input.targetUserId },
      data: {
        isLocked: true,
        lockedAt: now,
        lockReason: input.reason ?? "Khóa bởi quản trị viên",
      },
    });

    // Immediate logout by deleting active sessions
    await tx.session.deleteMany({
      where: { userId: input.targetUserId },
    });

    // Cancel upcoming owned activities
    const upcomingOwned = await tx.activity.findMany({
      where: {
        ownerId: input.targetUserId,
        status: ACTIVITY_STATUS.OPEN,
        startTime: { gt: now },
      },
      select: { id: true },
    });

    if (upcomingOwned.length > 0) {
      const ownedIds = upcomingOwned.map((a) => a.id);
      await tx.activity.updateMany({
        where: { id: { in: ownedIds } },
        data: {
          status: ACTIVITY_STATUS.CANCELLED,
          cancelledAt: now,
          cancelledById: input.adminId,
          version: { increment: 1 },
        },
      });
      await tx.joinRequest.updateMany({
        where: {
          activityId: { in: ownedIds },
          status: JOIN_REQUEST_STATUS.PENDING,
        },
        data: { status: JOIN_REQUEST_STATUS.CANCELLED },
      });
    }

    // Cancel upcoming join requests of locked user
    const upcomingRequests = await tx.joinRequest.findMany({
      where: {
        userId: input.targetUserId,
        status: {
          in: [JOIN_REQUEST_STATUS.PENDING, JOIN_REQUEST_STATUS.APPROVED],
        },
        activity: {
          status: ACTIVITY_STATUS.OPEN,
          startTime: { gt: now },
        },
      },
      select: { id: true, status: true, activityId: true },
    });

    for (const req of upcomingRequests) {
      await tx.joinRequest.update({
        where: { id: req.id },
        data: { status: JOIN_REQUEST_STATUS.CANCELLED },
      });
      if (req.status === JOIN_REQUEST_STATUS.APPROVED) {
        await tx.activity.update({
          where: { id: req.activityId },
          data: {
            approvedCount: { decrement: 1 },
            version: { increment: 1 },
          },
        });
      }
    }

    return { locked: true };
  });
}

export async function hideActivityByAdmin(input: {
  activityId: string;
  adminId: string;
  reason?: string;
}) {
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const activity = await tx.activity.findUnique({
      where: { id: input.activityId },
    });
    if (!activity) {
      throw new BusinessRuleError("Không tìm thấy kèo.", 404);
    }

    const isUpcoming = activity.startTime.getTime() > now.getTime();
    const affectedRequests = isUpcoming ? await tx.joinRequest.findMany({
      where: { activityId: activity.id, status: { in: [JOIN_REQUEST_STATUS.PENDING, JOIN_REQUEST_STATUS.APPROVED] } },
      select: { userId: true },
    }) : [];
    const updated = await tx.activity.update({
      where: { id: activity.id },
      data: {
        isHidden: true,
        hiddenReason: input.reason ?? "Vi phạm quy định",
        status: isUpcoming ? ACTIVITY_STATUS.CANCELLED : activity.status,
        cancelledAt: isUpcoming && !activity.cancelledAt ? now : activity.cancelledAt,
        cancelledById: isUpcoming ? input.adminId : activity.cancelledById,
        version: { increment: 1 },
      },
    });
    if (isUpcoming) {
      await tx.joinRequest.updateMany({
        where: {
          activityId: activity.id,
          status: { in: [JOIN_REQUEST_STATUS.PENDING, JOIN_REQUEST_STATUS.APPROVED] },
        },
        data: { status: JOIN_REQUEST_STATUS.CANCELLED },
      });
      const recipients = Array.from(new Set(affectedRequests.map((row) => row.userId)));
      if (recipients.length) {
        await tx.notification.createMany({
          data: recipients.map((userId) => ({
          userId,
          message: `Kèo "${activity.title}" đã được quản trị viên đóng.`,
          link: `/activities/${activity.id}`,
          })),
        });
      }
    }
    return updated;
  });
}

export async function restoreActivityByAdmin(input: { activityId: string; adminId: string }) {
  const admin = await prisma.user.findUnique({ where: { id: input.adminId }, select: { role: true } });
  if (admin?.role !== USER_ROLES.ADMIN) throw new BusinessRuleError("Chỉ quản trị viên mới có quyền khôi phục kèo.", 403);
  return prisma.activity.update({
    where: { id: input.activityId },
    data: { isHidden: false, hiddenReason: null, version: { increment: 1 } },
  });
}

export async function unlockUserAccount(input: { targetUserId: string; adminId: string }) {
  const admin = await prisma.user.findUnique({ where: { id: input.adminId }, select: { role: true } });
  if (admin?.role !== USER_ROLES.ADMIN) throw new BusinessRuleError("Chỉ quản trị viên mới có quyền mở khóa tài khoản.", 403);
  return prisma.user.update({
    where: { id: input.targetUserId },
    data: { isLocked: false, lockedAt: null, lockReason: null },
    select: { id: true, name: true, email: true, isLocked: true },
  });
}

export async function editAttendanceByAdmin(input: {
  requestId: string; adminId: string; attendanceStatus: "PRESENT" | "ABSENT";
}) {
  const admin = await prisma.user.findUnique({ where: { id: input.adminId }, select: { role: true } });
  if (admin?.role !== USER_ROLES.ADMIN) throw new BusinessRuleError("Chỉ quản trị viên mới có quyền sửa điểm danh.", 403);
  const joinRequest = await prisma.joinRequest.findUnique({ where: { id: input.requestId }, include: { activity: true } });
  if (!joinRequest || joinRequest.status !== JOIN_REQUEST_STATUS.APPROVED) throw new BusinessRuleError("Không tìm thấy lượt tham gia hợp lệ.", 404);
  const now = new Date();
  const attendanceClosedAt = joinRequest.attendanceMarkedAt
    ? joinRequest.attendanceMarkedAt.getTime() + BUSINESS_WINDOWS_MS.ABSENCE_REPORT_WINDOW_AFTER_ATTENDANCE
    : joinRequest.activity.startTime.getTime() + BUSINESS_WINDOWS_MS.ATTENDANCE_WINDOW_AFTER_START;
  if (now.getTime() > attendanceClosedAt) throw new BusinessRuleError("Đã hết thời hạn chỉnh sửa điểm danh.");
  return prisma.joinRequest.update({
    where: { id: input.requestId },
    data: { attendanceStatus: input.attendanceStatus, attendanceMarkedAt: now, attendanceMarkedById: input.adminId },
  });
}

export async function resolveReport(input: {
  reportId: string;
  adminId: string;
  status: "RESOLVED" | "DISMISSED";
  isViolationConfirmed: boolean;
  adminNote?: string;
  waivePenaltyJoinRequestId?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const report = await tx.report.update({
      where: { id: input.reportId },
      data: {
        status: input.status,
        isViolationConfirmed: input.isViolationConfirmed,
        reviewedById: input.adminId,
        reviewedAt: new Date(),
        adminNote: input.adminNote,
      },
    });

    if (input.waivePenaltyJoinRequestId) {
      await tx.joinRequest.update({
        where: { id: input.waivePenaltyJoinRequestId },
        data: { penaltyWaived: true },
      });
    }

    if (
      input.isViolationConfirmed &&
      report.category === "OWNER_NO_SHOW" &&
      report.activityId
    ) {
      // Void attendance on that activity
      await tx.joinRequest.updateMany({
        where: { activityId: report.activityId },
        data: {
          attendanceStatus: ATTENDANCE_STATUS.UNMARKED,
          attendanceMarkedAt: null,
          attendanceMarkedById: null,
        },
      });
    }

    return report;
  });
}

export async function getUserStats(userId: string, now = new Date()) {
  const [participationsCount, approvedRequests, ownedCancelled, confirmedNoShow] =
    await Promise.all([
      prisma.joinRequest.count({
        where: {
          userId,
          status: JOIN_REQUEST_STATUS.APPROVED,
          attendanceStatus: { not: ATTENDANCE_STATUS.ABSENT },
          activity: {
            status: ACTIVITY_STATUS.OPEN,
            startTime: { lte: now },
          },
        },
      }),
      prisma.joinRequest.findMany({
        where: {
          userId,
          penaltyWaived: false,
          status: {
            in: [JOIN_REQUEST_STATUS.APPROVED, JOIN_REQUEST_STATUS.WITHDRAWN],
          },
        },
        include: {
          activity: {
            select: { startTime: true, status: true },
          },
        },
      }),
      prisma.activity.findMany({
        where: {
          ownerId: userId,
          cancelledById: userId,
          status: ACTIVITY_STATUS.CANCELLED,
          approvedCount: { gt: 0 },
          cancelledAt: { not: null },
        },
        select: { startTime: true, cancelledAt: true },
      }),
      prisma.report.findMany({
        where: {
          targetUserId: userId,
          category: "OWNER_NO_SHOW",
          status: REPORT_STATUS.RESOLVED,
          isViolationConfirmed: true,
          activityId: { not: null },
        },
        distinct: ["activityId"],
        select: { activityId: true },
      }),
    ]);

  let bomCount = confirmedNoShow.length;

  for (const req of approvedRequests) {
    if (
      req.status === JOIN_REQUEST_STATUS.APPROVED &&
      req.attendanceStatus === ATTENDANCE_STATUS.ABSENT
    ) {
      bomCount += 1;
      continue;
    }

    if (
      req.status === JOIN_REQUEST_STATUS.WITHDRAWN &&
      req.withdrawnAt &&
      req.activity.status === ACTIVITY_STATUS.OPEN
    ) {
      const withinGrace =
        req.reviewedAt &&
        req.withdrawnAt.getTime() - req.reviewedAt.getTime() <=
          BUSINESS_WINDOWS_MS.WITHDRAW_GRACE_AFTER_APPROVAL;
      const withinTwoHours =
        req.activity.startTime.getTime() - req.withdrawnAt.getTime() <
        BUSINESS_WINDOWS_MS.REGISTRATION_CUTOFF_BEFORE_START;

      if (withinTwoHours && !withinGrace) {
        bomCount += 1;
      }
    }
  }

  for (const act of ownedCancelled) {
    if (
      act.cancelledAt &&
      act.startTime.getTime() - act.cancelledAt.getTime() <
        BUSINESS_WINDOWS_MS.REGISTRATION_CUTOFF_BEFORE_START
    ) {
      bomCount += 1;
    }
  }

  return {
    participationsCount,
    bomCount,
  };
}
