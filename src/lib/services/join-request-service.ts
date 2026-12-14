import { prisma } from "@/lib/prisma";
import {
  ACTIVITY_STATUS,
  ATTENDANCE_STATUS,
  BUSINESS_WINDOWS_MS,
  JOIN_REQUEST_STATUS,
} from "@/lib/domain/constants";
import {
  isWithinAttendanceWindow,
  isWithinRegistrationWindow,
} from "@/lib/domain/time";
import { BusinessRuleError } from "./activity-service";

export async function requestToJoin(activityId: string, userId: string) {
  const [user, activity, existing] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, isLocked: true },
    }),
    prisma.activity.findUnique({
      where: { id: activityId },
    }),
    prisma.joinRequest.findUnique({
      where: { activityId_userId: { activityId, userId } },
    }),
  ]);

  if (!user || user.isLocked) {
    throw new BusinessRuleError("Tài khoản không hợp lệ hoặc đã bị khóa.", 403);
  }
  if (!activity || activity.isHidden || activity.status !== ACTIVITY_STATUS.OPEN) {
    throw new BusinessRuleError("Kèo không tồn tại hoặc không còn mở.", 404);
  }
  if (activity.ownerId === userId) {
    throw new BusinessRuleError("Chủ kèo không thể tự xin tham gia kèo của mình.");
  }

  const block = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: userId, blockedId: activity.ownerId },
        { blockerId: activity.ownerId, blockedId: userId },
      ],
    },
  });
  if (block) {
    throw new BusinessRuleError("Không thể xin tham gia kèo này.", 403);
  }

  if (existing) {
    throw new BusinessRuleError(
      "Bạn đã gửi yêu cầu cho kèo này trước đó và không thể gửi lại."
    );
  }

  const now = new Date();
  if (!isWithinRegistrationWindow(activity.startTime, now)) {
    throw new BusinessRuleError("Kèo đã đóng đăng ký (còn dưới 2 tiếng).");
  }
  if (activity.approvedCount >= activity.slotsNeeded) {
    throw new BusinessRuleError("Kèo đã đủ người.");
  }

  return prisma.$transaction(async (tx) => {
    const request = await tx.joinRequest.create({
      data: {
        activityId,
        userId,
        status: JOIN_REQUEST_STATUS.PENDING,
        requestedAt: now,
      },
    });

    await tx.notification.create({
      data: {
        userId: activity.ownerId,
        message: `${user.name} đã xin tham gia kèo "${activity.title}".`,
        link: `/activities/${activity.id}/manage`,
      },
    });

    return request;
  });
}

export async function approveJoinRequest(requestId: string, ownerId: string) {
  return prisma.$transaction(async (tx) => {
    const joinRequest = await tx.joinRequest.findUnique({
      where: { id: requestId },
      include: { activity: true },
    });

    if (!joinRequest) {
      throw new BusinessRuleError("Không tìm thấy yêu cầu tham gia.", 404);
    }

    const { activity } = joinRequest;
    if (activity.ownerId !== ownerId) {
      throw new BusinessRuleError("Bạn không có quyền duyệt yêu cầu này.", 403);
    }
    if (joinRequest.status !== JOIN_REQUEST_STATUS.PENDING) {
      throw new BusinessRuleError("Yêu cầu không ở trạng thái chờ duyệt.");
    }
    if (activity.status !== ACTIVITY_STATUS.OPEN || activity.isHidden) {
      throw new BusinessRuleError("Kèo không còn mở.");
    }

    const now = new Date();
    if (!isWithinRegistrationWindow(activity.startTime, now)) {
      throw new BusinessRuleError("Đã quá hạn duyệt (còn dưới 2 tiếng trước giờ hẹn).");
    }
    if (activity.approvedCount >= activity.slotsNeeded) {
      throw new BusinessRuleError("Kèo đã đủ người.");
    }

    // Optimistic concurrency + slot guard
    const updatedActivity = await tx.activity.updateMany({
      where: {
        id: activity.id,
        version: activity.version,
        status: ACTIVITY_STATUS.OPEN,
        isHidden: false,
        approvedCount: { lt: activity.slotsNeeded },
      },
      data: {
        approvedCount: { increment: 1 },
        version: { increment: 1 },
      },
    });

    if (updatedActivity.count === 0) {
      throw new BusinessRuleError(
        "Kèo vừa đủ người hoặc có thay đổi đồng thời. Vui lòng thử lại.",
        409
      );
    }

    const updatedRequest = await tx.joinRequest.update({
      where: { id: joinRequest.id },
      data: {
        status: JOIN_REQUEST_STATUS.APPROVED,
        reviewedAt: now,
      },
    });

    await tx.notification.create({
      data: {
        userId: joinRequest.userId,
        message: `Yêu cầu tham gia kèo "${activity.title}" của bạn đã được duyệt.`,
        link: `/activities/${activity.id}`,
      },
    });

    return updatedRequest;
  });
}

export async function rejectJoinRequest(requestId: string, ownerId: string) {
  return prisma.$transaction(async (tx) => {
    const joinRequest = await tx.joinRequest.findUnique({
      where: { id: requestId },
      include: { activity: true },
    });

    if (!joinRequest) {
      throw new BusinessRuleError("Không tìm thấy yêu cầu tham gia.", 404);
    }
    if (joinRequest.activity.ownerId !== ownerId) {
      throw new BusinessRuleError("Bạn không có quyền từ chối yêu cầu này.", 403);
    }
    if (joinRequest.status !== JOIN_REQUEST_STATUS.PENDING) {
      throw new BusinessRuleError("Chỉ có thể từ chối yêu cầu đang chờ duyệt.");
    }

    const updated = await tx.joinRequest.update({
      where: { id: joinRequest.id },
      data: {
        status: JOIN_REQUEST_STATUS.REJECTED,
        reviewedAt: new Date(),
      },
    });

    await tx.notification.create({
      data: {
        userId: joinRequest.userId,
        message: `Yêu cầu tham gia kèo "${joinRequest.activity.title}" đã bị từ chối.`,
        link: `/activities/${joinRequest.activity.id}`,
      },
    });

    return updated;
  });
}

export async function withdrawJoinRequest(requestId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const joinRequest = await tx.joinRequest.findUnique({
      where: { id: requestId },
      include: { activity: true },
    });

    if (!joinRequest) {
      throw new BusinessRuleError("Không tìm thấy yêu cầu tham gia.", 404);
    }
    if (joinRequest.userId !== userId) {
      throw new BusinessRuleError("Bạn không có quyền rút yêu cầu này.", 403);
    }
    if (
      joinRequest.status !== JOIN_REQUEST_STATUS.PENDING &&
      joinRequest.status !== JOIN_REQUEST_STATUS.APPROVED
    ) {
      throw new BusinessRuleError("Yêu cầu không thể rút ở trạng thái hiện tại.");
    }

    const now = new Date();
    const { activity } = joinRequest;
    if (activity.startTime.getTime() <= now.getTime()) {
      throw new BusinessRuleError("Chỉ có thể rút trước giờ hẹn.");
    }

    if (joinRequest.status === JOIN_REQUEST_STATUS.APPROVED) {
      const updatedActivity = await tx.activity.updateMany({
        where: {
          id: activity.id,
          version: activity.version,
          approvedCount: { gt: 0 },
        },
        data: {
          approvedCount: { decrement: 1 },
          version: { increment: 1 },
        },
      });
      if (updatedActivity.count === 0) {
        throw new BusinessRuleError("Dữ liệu kèo vừa thay đổi, vui lòng thử lại.", 409);
      }
    }

    const updated = await tx.joinRequest.update({
      where: { id: joinRequest.id },
      data: {
        status: JOIN_REQUEST_STATUS.WITHDRAWN,
        withdrawnAt: now,
      },
    });

    await tx.notification.create({
      data: {
        userId: activity.ownerId,
        message: `Một thành viên đã rút khỏi kèo "${activity.title}".`,
        link: `/activities/${activity.id}/manage`,
      },
    });

    return updated;
  });
}

export async function removeApprovedParticipant(requestId: string, ownerId: string) {
  return prisma.$transaction(async (tx) => {
    const joinRequest = await tx.joinRequest.findUnique({
      where: { id: requestId },
      include: { activity: true },
    });

    if (!joinRequest) {
      throw new BusinessRuleError("Không tìm thấy thành viên.", 404);
    }
    const { activity } = joinRequest;
    if (activity.ownerId !== ownerId) {
      throw new BusinessRuleError("Bạn không có quyền mời thành viên ra.", 403);
    }
    if (joinRequest.status !== JOIN_REQUEST_STATUS.APPROVED) {
      throw new BusinessRuleError("Chỉ có thể mời ra thành viên đã được duyệt.");
    }

    const now = new Date();
    if (activity.startTime.getTime() <= now.getTime()) {
      throw new BusinessRuleError("Chỉ có thể mời thành viên ra trước giờ hẹn.");
    }

    const updatedActivity = await tx.activity.updateMany({
      where: {
        id: activity.id,
        version: activity.version,
        approvedCount: { gt: 0 },
      },
      data: {
        approvedCount: { decrement: 1 },
        version: { increment: 1 },
      },
    });
    if (updatedActivity.count === 0) {
      throw new BusinessRuleError("Dữ liệu kèo vừa thay đổi, vui lòng thử lại.", 409);
    }

    const updated = await tx.joinRequest.update({
      where: { id: joinRequest.id },
      data: { status: JOIN_REQUEST_STATUS.REMOVED },
    });

    await tx.notification.create({
      data: {
        userId: joinRequest.userId,
        message: `Bạn đã được mời ra khỏi kèo "${activity.title}".`,
        link: `/activities/${activity.id}`,
      },
    });

    return updated;
  });
}

export async function markAttendance(input: {
  requestId: string;
  actorId: string;
  attendanceStatus: "PRESENT" | "ABSENT";
}) {
  const joinRequest = await prisma.joinRequest.findUnique({
    where: { id: input.requestId },
    include: { activity: true },
  });

  if (!joinRequest) {
    throw new BusinessRuleError("Không tìm thấy yêu cầu tham gia.", 404);
  }
  const { activity } = joinRequest;
  if (activity.ownerId !== input.actorId) {
    throw new BusinessRuleError("Chỉ chủ kèo mới được điểm danh.", 403);
  }
  if (activity.status === ACTIVITY_STATUS.CANCELLED) {
    throw new BusinessRuleError("Không thể điểm danh kèo đã hủy.");
  }
  if (joinRequest.status !== JOIN_REQUEST_STATUS.APPROVED) {
    throw new BusinessRuleError("Chỉ điểm danh người đã được duyệt.");
  }

  const now = new Date();
  if (!isWithinAttendanceWindow(activity.startTime, now)) {
    throw new BusinessRuleError(
      "Chỉ được điểm danh trong vòng 48 giờ kể từ giờ hẹn."
    );
  }

  return prisma.joinRequest.update({
    where: { id: joinRequest.id },
    data: {
      attendanceStatus: input.attendanceStatus,
      attendanceMarkedAt: now,
      attendanceMarkedById: input.actorId,
    },
  });
}

export async function finalizeExpiredAttendance(now = new Date()) {
  const cutoff = new Date(
    now.getTime() - BUSINESS_WINDOWS_MS.ATTENDANCE_WINDOW_AFTER_START
  );

  return prisma.joinRequest.updateMany({
    where: {
      status: JOIN_REQUEST_STATUS.APPROVED,
      attendanceStatus: ATTENDANCE_STATUS.UNMARKED,
      activity: {
        status: ACTIVITY_STATUS.OPEN,
        startTime: { lte: cutoff },
      },
    },
    data: {
      attendanceStatus: ATTENDANCE_STATUS.PRESENT,
      attendanceMarkedAt: now,
    },
  });
}
