import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, CheckCircle2, Plus, UsersRound } from "lucide-react";
import { getMyActivities } from "@/lib/services/profile-service";
import { getSession } from "@/lib/server/session";
import { deriveActivityState, formatVietnamDateTime } from "@/lib/domain/time";
import { ACTIVITY_STATUS, ATTENDANCE_STATUS, JOIN_REQUEST_STATUS } from "@/lib/domain/constants";
import { getCurrentTime } from "@/lib/domain/clock";

const statusLabels: Record<string, string> = { PENDING: "Đang chờ", APPROVED: "Đã duyệt", REJECTED: "Đã từ chối", WITHDRAWN: "Đã rút", REMOVED: "Đã mời ra", CANCELLED: "Đã đóng" };

export default async function MyActivitiesPage() {
  const session = await getSession(); if (!session) redirect("/sign-in");
  const data = await getMyActivities(session.user.id);
  const nowMs = getCurrentTime().getTime();
  const history = data.joined.filter(
    (item) =>
      item.status === JOIN_REQUEST_STATUS.APPROVED &&
      item.activity.status !== ACTIVITY_STATUS.CANCELLED &&
      new Date(item.activity.startTime).getTime() <= nowMs
  );
  const activeJoined = data.joined.filter((item) => !history.some((h) => h.id === item.id));
  return <main id="main-content" className="page-shell">
    <header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> SỔ HẸN CỦA BẠN</p><h1>Kèo của tôi</h1><p>Theo dõi cuộc hẹn bạn đã tạo, yêu cầu đang xin và lịch sử tham gia.</p></header>
    <section className="panel"><div className="panel-head"><div><h2>Kèo mình tạo</h2><p className="form-note">Quản lý người tham gia, cập nhật hoặc hủy trước giờ hẹn.</p></div><Link className="button button-primary button-small" href="/activities/new"><Plus size={15} /> Tạo kèo</Link></div>
      {data.owned.length ? data.owned.map((activity) => <div className="list-row" key={activity.id}><span className="board-icon"><CalendarDays size={18} /></span><div className="list-row-main"><strong><Link href={`/activities/${activity.id}/manage`}>{activity.title}</Link></strong><small>{formatVietnamDateTime(activity.startTime)} · {activity.category.name} · {activity._count.joinRequests} yêu cầu đang chờ</small></div><span className="status-pill">{deriveActivityState(activity) === "OPEN" ? "Đang mở" : deriveActivityState(activity) === "FULL" ? "Đủ người" : deriveActivityState(activity) === "REGISTRATION_CLOSED" ? "Đã đóng đăng ký" : deriveActivityState(activity) === "CANCELLED" ? "Đã hủy" : "Đã kết thúc"}</span></div>) : <div className="empty-state"><span className="empty-icon"><Plus size={21} /></span><h3>Bạn chưa tạo kèo nào</h3><p>Hãy rủ mọi người cùng học, chơi thể thao hoặc khám phá một quán mới.</p><Link className="button button-primary button-small" href="/activities/new">Tạo kèo đầu tiên</Link></div>}
    </section>
    <section className="panel"><div className="panel-head"><div><h2>Yêu cầu của tôi</h2><p className="form-note">Bạn không thể gửi yêu cầu lần thứ hai cho cùng một kèo đã rút hoặc bị từ chối.</p></div><UsersRound size={20} /></div>
      {activeJoined.length ? activeJoined.map(({ id, status, activity }) => <div className="list-row" key={id}><span className="board-icon orange"><CalendarDays size={18} /></span><div className="list-row-main"><strong><Link href={`/activities/${activity.id}`}>{activity.title}</Link></strong><small>{activity.owner.name} · {formatVietnamDateTime(activity.startTime)} · {activity.category.name}</small></div><span className={`status-pill ${status === "PENDING" ? "status-pending" : status === "APPROVED" ? "status-approved" : ""}`}>{statusLabels[status] ?? status}</span></div>) : <div className="empty-state"><span className="empty-icon"><UsersRound size={20} /></span><h3>Chưa có kèo nào trong danh sách</h3><p>Khám phá kèo đang mở và xin tham gia khi tìm thấy cuộc hẹn phù hợp.</p><Link className="button button-primary button-small" href="/">Khám phá kèo</Link></div>}
    </section>
    <section className="panel"><div className="panel-head"><div><h2>Lịch sử tham gia</h2><p className="form-note">Các kèo đã qua mà bạn đã được duyệt tham gia.</p></div><CheckCircle2 size={20} /></div>
      {history.length ? history.map(({ id, attendanceStatus, activity }) => <div className="list-row" key={id}><span className="board-icon"><CheckCircle2 size={18} /></span><div className="list-row-main"><strong><Link href={`/activities/${activity.id}`}>{activity.title}</Link></strong><small>{activity.owner.name} · {formatVietnamDateTime(activity.startTime)} · {activity.category.name}</small></div><span className={`status-pill ${attendanceStatus === ATTENDANCE_STATUS.ABSENT ? "status-cancelled" : "status-approved"}`}>{attendanceStatus === ATTENDANCE_STATUS.ABSENT ? "Vắng mặt" : "Đã tham gia"}</span></div>) : <div className="empty-state"><span className="empty-icon"><CheckCircle2 size={20} /></span><h3>Chưa có lịch sử tham gia</h3><p>Khi bạn hoàn thành một kèo đã được duyệt, lịch sử sẽ lưu tại đây.</p></div>}
    </section>
  </main>;
}
