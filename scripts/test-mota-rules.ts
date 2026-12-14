import "dotenv/config";
import assert from "node:assert/strict";
import { prisma } from "../src/lib/prisma";
import {
  createActivity,
  getActivityForViewer,
  updateActivity,
} from "../src/lib/services/activity-service";
import {
  approveJoinRequest,
  markAttendance,
  requestToJoin,
  withdrawJoinRequest,
} from "../src/lib/services/join-request-service";
import {
  blockUser,
  editAttendanceByAdmin,
  getUserStats,
  lockUserAccount,
} from "../src/lib/services/moderation-service";
import { ACTIVITY_STATUS, ATTENDANCE_STATUS, JOIN_REQUEST_STATUS, USER_ROLES } from "../src/lib/domain/constants";

async function cleanup(tag: string) {
  const users = await prisma.user.findMany({
    where: { email: { startsWith: tag } },
    select: { id: true },
  });
  const userIds = users.map((u) => u.id);
  if (!userIds.length) return;

  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.block.deleteMany({
    where: { OR: [{ blockerId: { in: userIds } }, { blockedId: { in: userIds } }] },
  });
  await prisma.report.deleteMany({
    where: { OR: [{ reporterId: { in: userIds } }, { targetUserId: { in: userIds } }] },
  });
  await prisma.joinRequest.deleteMany({
    where: { OR: [{ userId: { in: userIds } }, { activity: { ownerId: { in: userIds } } }] },
  });
  await prisma.activity.deleteMany({ where: { ownerId: { in: userIds } } });
  await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.account.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
}

async function main() {
  const tag = `test_${Date.now()}_`;
  const category = await prisma.category.findFirst({ where: { isActive: true } });
  const school = await prisma.schoolDomain.findFirst({ where: { isActive: true } });
  assert.ok(category, "Seeded category is required");
  assert.ok(school, "Seeded school domain is required");

  try {
    const [owner, studentA, studentB, admin] = await Promise.all([
      prisma.user.create({
        data: {
          email: `${tag}owner@${school.domain}`,
          name: "Test Owner",
          role: USER_ROLES.STUDENT,
          schoolId: school.id,
          phoneNumber: "0901000001",
        },
      }),
      prisma.user.create({
        data: {
          email: `${tag}a@${school.domain}`,
          name: "Test Student A",
          role: USER_ROLES.STUDENT,
          schoolId: school.id,
        },
      }),
      prisma.user.create({
        data: {
          email: `${tag}b@${school.domain}`,
          name: "Test Student B",
          role: USER_ROLES.STUDENT,
          schoolId: school.id,
        },
      }),
      prisma.user.create({
        data: {
          email: `${tag}admin@${school.domain}`,
          name: "Test Admin",
          role: USER_ROLES.ADMIN,
        },
      }),
    ]);

    const future4h = new Date(Date.now() + 4 * 60 * 60 * 1000);
    const activity = await createActivity({
      ownerId: owner.id,
      categoryId: category.id,
      title: "Test Cầu lông 1 chỗ",
      description: "Test mô tả hoạt động cầu lông cho sinh viên.",
      startTime: future4h,
      area: "Quận 10",
      meetingPoint: "Sân cầu lông Bách Khoa cổng sau",
      slotsNeeded: 1,
    });

    // 1. Non-owner edit -> 403
    await assert.rejects(
      () => updateActivity({ activityId: activity.id, actorId: studentA.id, title: "Hack" }),
      /không có quyền/
    );

    // 2. Unapproved viewer cannot see meetingPoint or owner contact
    const beforeJoin = await getActivityForViewer(activity.id, { id: studentA.id, role: USER_ROLES.STUDENT });
    assert.equal(beforeJoin?.meetingPoint, null);
    assert.equal(beforeJoin?.owner.contact, null);

    // 3. Duplicate join request rejected
    const reqA = await requestToJoin(activity.id, studentA.id);
    await assert.rejects(() => requestToJoin(activity.id, studentA.id), /trước đó/);

    // 4. Concurrent approvals when 1 slot left -> exactly 1 succeeds
    const reqB = await requestToJoin(activity.id, studentB.id);
    const results = await Promise.allSettled([
      approveJoinRequest(reqA.id, owner.id),
      approveJoinRequest(reqB.id, owner.id),
    ]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);

    // 5. Approved viewer sees meetingPoint and owner contact
    const approvedReqId = fulfilled[0].value.id;
    const approvedUserId = approvedReqId === reqA.id ? studentA.id : studentB.id;
    const afterApprove = await getActivityForViewer(activity.id, {
      id: approvedUserId,
      role: USER_ROLES.STUDENT,
    });
    assert.equal(afterApprove?.meetingPoint, "Sân cầu lông Bách Khoa cổng sau");
    assert.equal(afterApprove?.owner.contact, "0901000001");

    // 6. Withdraw within 15m grace window -> 0 no-shows
    await withdrawJoinRequest(approvedReqId, approvedUserId);
    const statsAfterGrace = await getUserStats(approvedUserId);
    assert.equal(statsAfterGrace.bomCount, 0);

    // 7. Past activity (<48h): attendance mark ABSENT & admin override
    const past10h = new Date(Date.now() - 10 * 60 * 60 * 1000);
    const pastAct = await prisma.activity.create({
      data: {
        ownerId: owner.id,
        categoryId: category.id,
        title: "Test Past Activity",
        description: "Test past activity attendance",
        startTime: past10h,
        area: "Thủ Đức",
        meetingPoint: "Thư viện trung tâm",
        slotsNeeded: 2,
        approvedCount: 1,
        status: ACTIVITY_STATUS.OPEN,
      },
    });
    const pastReq = await prisma.joinRequest.create({
      data: {
        activityId: pastAct.id,
        userId: studentA.id,
        status: JOIN_REQUEST_STATUS.APPROVED,
        reviewedAt: new Date(past10h.getTime() - 4 * 60 * 60 * 1000),
      },
    });
    await markAttendance({
      requestId: pastReq.id,
      actorId: owner.id,
      attendanceStatus: ATTENDANCE_STATUS.ABSENT,
    });
    assert.equal((await getUserStats(studentA.id)).bomCount, 1);

    await editAttendanceByAdmin({
      requestId: pastReq.id,
      adminId: admin.id,
      attendanceStatus: ATTENDANCE_STATUS.PRESENT,
    });
    assert.equal((await getUserStats(studentA.id)).bomCount, 0);

    // 8. Block and lock account
    await blockUser(studentB.id, owner.id);
    const blockedView = await getActivityForViewer(activity.id, {
      id: studentB.id,
      role: USER_ROLES.STUDENT,
    });
    assert.equal(blockedView, null);

    await lockUserAccount({ targetUserId: owner.id, adminId: admin.id, reason: "Test lock" });
    const lockedOwner = await prisma.user.findUnique({ where: { id: owner.id } });
    assert.equal(lockedOwner?.isLocked, true);

    console.log("PASS: All MOTA.md SQL Server business rule checks passed.");
  } finally {
    await cleanup(tag);
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("FAIL: MOTA rules test failed:", err);
  process.exit(1);
});
