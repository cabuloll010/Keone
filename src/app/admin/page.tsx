import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { getAdminOverview } from "@/lib/services/admin-service";
import { getSession } from "@/lib/server/session";
import { AdminReportAction } from "@/components/app/admin-actions";

export default async function AdminPage() {
  const session = await getSession(); if (!session) redirect("/sign-in");
  if ((session.user as { role?: string }).role !== "ADMIN") forbidden();
  const overview = await getAdminOverview();
  return <main id="main-content" className="page-shell"><header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> KHÔNG GIAN QUẢN TRỊ</p><h1>Chào bạn, quản trị viên.</h1><p>Xử lý báo cáo và giữ cộng đồng KèoNè an toàn, dễ chịu.</p></header>
    <section className="metric-grid"><div className="metric-card"><span>Sinh viên</span><strong>{overview.students}</strong></div><div className="metric-card"><span>Kèo đang mở</span><strong>{overview.openActivities}</strong></div><div className="metric-card"><span>Kèo hoàn thành</span><strong>{overview.completedActivities}</strong></div><div className="metric-card"><span>Báo cáo chờ xử lý</span><strong>{overview.pendingReports}</strong></div></section>
    <nav className="tabs" aria-label="Mục quản trị"><Link className="tab-link active" href="/admin">Tổng quan</Link><Link className="tab-link" href="/admin/reports">Báo cáo</Link><Link className="tab-link" href="/admin/activities">Kèo</Link><Link className="tab-link" href="/admin/users">Tài khoản</Link><Link className="tab-link" href="/admin/categories">Danh mục</Link></nav>
    <section className="panel"><div className="panel-head"><div><h2>Báo cáo cần xem</h2><p className="form-note">Đọc nội dung trước khi kết luận. Mọi quyết định đều lưu lại trong hồ sơ.</p></div><Link className="button button-secondary button-small" href="/admin/reports">Xem tất cả</Link></div>
      {overview.latestReports.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Báo cáo</th><th>Người gửi</th><th>Đối tượng</th><th>Ngày gửi</th><th>Thao tác</th></tr></thead><tbody>{overview.latestReports.map((report) => <tr key={report.id}><td><strong>{report.category}</strong><small>{report.description}</small>{report.activity && <small>Kèo: {report.activity.title}</small>}</td><td>{report.reporter.name}</td><td>{report.targetUser?.name ?? "Kèo"}</td><td>{new Date(report.createdAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</td><td><AdminReportAction reportId={report.id} activityId={report.activity?.id} /></td></tr>)}</tbody></table></div> : <div className="empty-state"><h3>Không có báo cáo đang chờ</h3><p>Bạn có thể xem số liệu tổng hợp hoặc kiểm tra tài khoản và danh mục.</p></div>}
    </section>
  </main>;
}
