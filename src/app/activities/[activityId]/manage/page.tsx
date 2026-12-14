import Link from "next/link";
import { forbidden, notFound, redirect } from "next/navigation";
import { CalendarDays, Clock3, MapPin, UsersRound } from "lucide-react";
import { ActivityControls, OwnerRequestActions } from "@/components/app/activity-controls";
import { prisma } from "@/lib/prisma";
import { ACTIVITY_STATUS, JOIN_REQUEST_STATUS, USER_ROLES } from "@/lib/domain/constants";
import { deriveActivityState, formatVietnamDateTime, isWithinRegistrationWindow } from "@/lib/domain/time";
import { getSession } from "@/lib/server/session";
import { getCurrentTime } from "@/lib/domain/clock";

const stateLabels: Record<string, string> = {
  OPEN: "Đang mở",
  FULL: "Đủ người",
  REGISTRATION_CLOSED: "Đóng đăng ký",
  COMPLETED: "Hoàn thành",
  ENDED_EMPTY: "Đã kết thúc",
  CANCELLED: "Đã hủy",
};

export default async function ManageActivityPage({
  params,
}: {
  params: Promise<{ activityId: string }>;
}) {
  const [{ activityId }, session] = await Promise.all([params, getSession()]);
  if (!session) redirect("/sign-in");

  const activity = await prisma.activity.findUnique({
    where: { id: activityId },
    include: {
      category: { select: { name: true } },
      joinRequests: {
        where: {
          status: {
            in: [JOIN_REQUEST_STATUS.PENDING, JOIN_REQUEST_STATUS.APPROVED],
          },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phoneNumber: true,
              faculty: true,
              studyYear: true,
            },
          },
        },
        orderBy: { requestedAt: "asc" },
      },
    },
  });

  if (!activity) notFound();
  if (activity.ownerId !== session.user.id) forbidden();

  const now = getCurrentTime();
  const isUpcoming = activity.startTime.getTime() > now.getTime();
  const state = deriveActivityState({ ...activity, now });
  const remaining = Math.max(0, activity.slotsNeeded - activity.approvedCount);
  const registrationOpen = isWithinRegistrationWindow(activity.startTime, now) && remaining > 0;
  const isAdmin = (session.user as { role?: string }).role === USER_ROLES.ADMIN;

  return (
    <main id="main-content" className="page-shell detail-layout">
      <section>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href={`/activities/${activity.id}`} className="nav-link">
            ← Xem trang kèo
          </Link>
          <Link href="/my-activities" className="nav-link">
            Kèo của tôi
          </Link>
        </div>

        <div style={{ marginTop: 20 }}>
          <span className="category-pill">{activity.category.name}</span>
          <span style={{ display: "inline-block", width: 9 }} />
          <span className={`status-pill ${activity.status === ACTIVITY_STATUS.CANCELLED ? "status-cancelled" : ""}`}>
            {stateLabels[state] ?? state}
          </span>
        </div>

        <h1 className="detail-title">Quản lý: {activity.title}</h1>

        <div className="detail-facts">
          <div className="fact">
            <CalendarDays size={18} />
            <span>
              <strong>Thời gian</strong>
              <small>{formatVietnamDateTime(activity.startTime)} · giờ Việt Nam</small>
            </span>
          </div>
          <div className="fact">
            <MapPin size={18} />
            <span>
              <strong>Khu vực</strong>
              <small>{activity.area}</small>
            </span>
          </div>
          <div className="fact">
            <UsersRound size={18} />
            <span>
              <strong>Đã duyệt</strong>
              <small>{activity.approvedCount} / {activity.slotsNeeded} chỗ</small>
            </span>
          </div>
          <div className="fact">
            <Clock3 size={18} />
            <span>
              <strong>Điểm hẹn</strong>
              <small>{activity.meetingPoint}</small>
            </span>
          </div>
        </div>

        <section className="panel" style={{ marginTop: 22 }}>
          <div className="panel-head">
            <div>
              <h2>Yêu cầu & điểm danh</h2>
              <p className="form-note">
                Duyệt trước giờ hẹn ít nhất 2 tiếng. Sau giờ hẹn, điểm danh trong vòng 48 giờ.
              </p>
            </div>
            <span className="status-pill">{activity.joinRequests.length}</span>
          </div>

          {activity.joinRequests.length ? (
            <div className="participant-list">
              {activity.joinRequests.map((request) => (
                <div key={request.id} className="participant-row">
                  <span className="owner-avatar">
                    {request.user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <strong>{request.user.name}</strong>
                    <small>
                      {request.status === JOIN_REQUEST_STATUS.APPROVED
                        ? request.user.phoneNumber || request.user.email
                        : request.user.faculty || "Đang chờ chủ kèo xem xét"}
                    </small>
                  </div>
                  <OwnerRequestActions
                    requestId={request.id}
                    status={request.status}
                    isUpcoming={isUpcoming}
                    attendanceStatus={request.attendanceStatus}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">
                <UsersRound size={20} />
              </span>
              <h3>Chưa có yêu cầu tham gia</h3>
              <p>Khi có sinh viên xin tham gia, yêu cầu sẽ hiện ở đây để bạn duyệt.</p>
            </div>
          )}
        </section>
      </section>

      <aside className="detail-sidebar">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Thao tác chủ kèo</h2>
              <p className="form-note">Quản lý kèo của bạn trước giờ hẹn.</p>
            </div>
          </div>
          <div className="sidebar-actions">
            {activity.status === ACTIVITY_STATUS.OPEN && !activity.isHidden && isUpcoming && (
              <Link className="button button-secondary" href={`/activities/${activity.id}/edit`}>
                Chỉnh sửa kèo
              </Link>
            )}
            <ActivityControls
              activityId={activity.id}
              ownerId={activity.ownerId}
              viewerId={session.user.id}
              isOwner
              isAdmin={isAdmin}
              isOpen={activity.status === ACTIVITY_STATUS.OPEN && !activity.isHidden}
              registrationOpen={registrationOpen}
            />
          </div>
        </div>
      </aside>
    </main>
  );
}
