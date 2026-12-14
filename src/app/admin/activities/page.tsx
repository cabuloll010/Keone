import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { AdminActivityVisibility } from "@/components/app/admin-actions";
import { getAdminActivities } from "@/lib/services/admin-service";
import { getSession } from "@/lib/server/session";
import { formatVietnamDateTime } from "@/lib/domain/time";

export default async function AdminActivitiesPage() {
  const session = await getSession(); if (!session) redirect("/sign-in");
  if ((session.user as { role?: string }).role !== "ADMIN") forbidden();
  const activities = await getAdminActivities();
  return <main id="main-content" className="page-shell"><header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> NỘI DUNG CỘNG ĐỒNG</p><h1>Quản lý kèo</h1><p>Ẩn nội dung vi phạm; khôi phục kèo đã ẩn để hiển thị lại trong danh sách.</p></header><nav className="tabs" aria-label="Mục quản trị"><Link className="tab-link" href="/admin">Tổng quan</Link><Link className="tab-link" href="/admin/reports">Báo cáo</Link><Link className="tab-link active" href="/admin/activities">Kèo</Link><Link className="tab-link" href="/admin/users">Tài khoản</Link><Link className="tab-link" href="/admin/categories">Danh mục</Link></nav><section className="panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>Kèo</th><th>Chủ kèo</th><th>Thời gian</th><th>Thành viên</th><th>Trạng thái</th><th></th></tr></thead><tbody>{activities.map((activity) => <tr key={activity.id}><td><Link href={`/activities/${activity.id}`}><strong>{activity.title}</strong></Link><small>{activity.category.name} · {activity.area}</small></td><td>{activity.owner.name}</td><td>{formatVietnamDateTime(activity.startTime)}</td><td>{activity._count.joinRequests}</td><td>{activity.isHidden ? "Đang ẩn" : activity.status === "CANCELLED" ? "Đã hủy" : "Đang hiển thị"}</td><td><AdminActivityVisibility activityId={activity.id} hidden={activity.isHidden} /></td></tr>)}</tbody></table></div></section></main>;
}
