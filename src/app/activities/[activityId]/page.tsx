import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock3, MapPin, ShieldCheck, UsersRound } from "lucide-react";
import { ActivityControls, OwnerRequestActions } from "@/components/app/activity-controls";
import { prisma } from "@/lib/prisma";
import { ACTIVITY_STATUS, JOIN_REQUEST_STATUS, USER_ROLES } from "@/lib/domain/constants";
import { formatVietnamDateTime, isWithinRegistrationWindow } from "@/lib/domain/time";
import { getActivityForViewer } from "@/lib/services/activity-service";
import { getSession } from "@/lib/server/session";
import { getCurrentTime } from "@/lib/domain/clock";

export default async function ActivityDetailPage({ params }: { params: Promise<{ activityId: string }> }) {
  const [{ activityId }, session] = await Promise.all([params, getSession()]);
  const viewer = session?.user ? { id: session.user.id, role: (session.user as { role?: string }).role ?? USER_ROLES.STUDENT } : null;
  const activity = await getActivityForViewer(activityId, viewer);
  if (!activity) notFound();
  const isOwner = viewer?.id === activity.owner.id;
  const isAdmin = viewer?.role === USER_ROLES.ADMIN;
  const isUpcoming = activity.startTime.getTime() > getCurrentTime().getTime();
  const requests = isOwner ? await prisma.joinRequest.findMany({
    where: { activityId, status: { in: [JOIN_REQUEST_STATUS.PENDING, JOIN_REQUEST_STATUS.APPROVED] } },
    include: { user: { select: { id: true, name: true, email: true, phoneNumber: true, faculty: true, studyYear: true } } },
    orderBy: { requestedAt: "asc" },
  }) : [];
  const remaining = Math.max(0, activity.slotsNeeded - activity.approvedCount);
  const registrationOpen = isWithinRegistrationWindow(activity.startTime) && remaining > 0;
  const viewerRequest = activity.viewerRequest;
  return <main id="main-content" className="page-shell detail-layout">
    <section>
      <Link href="/" className="nav-link">← Quay lại danh sách</Link>
      <div style={{ marginTop: 20 }}><span className="category-pill">{activity.category.name}</span><span style={{ display: "inline-block", width: 9 }} />{activity.status === ACTIVITY_STATUS.CANCELLED || activity.isHidden ? <span className="status-pill status-cancelled">Đã đóng</span> : <span className="detail-status">{remaining ? `Còn ${remaining} chỗ` : "Đã đủ người"}</span>}</div>
      <h1 className="detail-title">{activity.title}</h1>
      <p className="detail-description">{activity.description}</p>
      <div className="detail-facts">
        <div className="fact"><CalendarDays size={18} /><span><strong>Thời gian</strong><small>{formatVietnamDateTime(activity.startTime)} · giờ Việt Nam</small></span></div>
        <div className="fact"><MapPin size={18} /><span><strong>Khu vực</strong><small>{activity.area}</small></span></div>
        <div className="fact"><UsersRound size={18} /><span><strong>Số người</strong><small>{activity.approvedCount} / {activity.slotsNeeded} đã được duyệt</small></span></div>
        <div className="fact"><Clock3 size={18} /><span><strong>Điểm hẹn</strong><small>{activity.meetingPoint ?? "Chỉ hiện sau khi chủ kèo duyệt yêu cầu"}</small></span></div>
      </div>
      <div className="private-note"><ShieldCheck size={15} style={{ verticalAlign: "-3px", marginRight: 6 }} />Số điện thoại, email và điểm hẹn cụ thể chỉ chia sẻ giữa chủ kèo và thành viên đã được duyệt.</div>
      {isOwner && <section className="panel" style={{ marginTop: 22 }}><div className="panel-head"><div><h2>Người tham gia</h2><p className="form-note">Tải lại trang để xem các yêu cầu mới.</p></div><span className="status-pill">{requests.length}</span></div>
        {requests.length ? <div className="participant-list">{requests.map((request) => <div key={request.id} className="participant-row"><span className="owner-avatar">{request.user.name.slice(0, 1).toUpperCase()}</span><div><strong>{request.user.name}</strong><small>{request.status === JOIN_REQUEST_STATUS.APPROVED ? (request.user.phoneNumber || request.user.email) : request.user.faculty || "Đang chờ chủ kèo xem xét"}</small></div><OwnerRequestActions requestId={request.id} status={request.status} isUpcoming={isUpcoming} attendanceStatus={request.attendanceStatus} /></div>)}</div> : <div className="empty-state"><span className="empty-icon"><UsersRound size={20} /></span><h3>Chưa có yêu cầu tham gia</h3><p>Khi có sinh viên xin tham gia, yêu cầu sẽ hiện ở đây.</p></div>}
      </section>}
      {isOwner && activity.status === ACTIVITY_STATUS.OPEN && <div className="form-actions"><Link className="button button-secondary" href={`/activities/${activity.id}/edit`}>Chỉnh sửa kèo</Link></div>}
    </section>
    <aside className="detail-sidebar"><div className="panel">
      <div className="owner-card"><span className="owner-avatar">{activity.owner.name.slice(0, 1).toUpperCase()}</span><span><strong>{activity.owner.name}</strong><small>{activity.owner.schoolName ?? "Sinh viên KèoNè"}{activity.owner.faculty ? ` · ${activity.owner.faculty}` : ""}</small></span></div>
      {activity.owner.contact ? <div className="private-note">Liên hệ chủ kèo: <strong>{activity.owner.contact}</strong></div> : <div className="private-note">Thông tin liên hệ sẽ hiện sau khi chủ kèo duyệt yêu cầu của bạn.</div>}
      <ActivityControls activityId={activity.id} ownerId={activity.owner.id} viewerId={viewer?.id} requestId={viewerRequest?.id} requestStatus={viewerRequest?.status} isOwner={isOwner} isAdmin={isAdmin} isOpen={activity.status === ACTIVITY_STATUS.OPEN && !activity.isHidden} registrationOpen={registrationOpen} />
    </div>
    <p className="form-note" style={{ padding: "0 5px" }}>Gặp nhau ở nơi công cộng và không chuyển tiền đặt cọc. KèoNè không thu phí.</p>
    </aside>
  </main>;
}
