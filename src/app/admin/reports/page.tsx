import { forbidden, redirect } from "next/navigation";
import Link from "next/link";
import { AdminReportAction } from "@/components/app/admin-actions";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server/session";

export default async function AdminReportsPage() {
  const session = await getSession(); if (!session) redirect("/sign-in");
  if ((session.user as { role?: string }).role !== "ADMIN") forbidden();
  const reports = await prisma.report.findMany({ include: { reporter: { select: { name: true } }, targetUser: { select: { id: true, name: true } }, activity: { select: { id: true, title: true } } }, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100 });
  return <main id="main-content" className="page-shell"><header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> KIỂM DUYỆT CỘNG ĐỒNG</p><h1>Báo cáo</h1><p>Xem nội dung, xác nhận vi phạm hoặc đóng báo cáo khi không đủ căn cứ.</p></header><nav className="tabs" aria-label="Mục quản trị"><Link className="tab-link" href="/admin">Tổng quan</Link><Link className="tab-link active" href="/admin/reports">Báo cáo</Link><Link className="tab-link" href="/admin/activities">Kèo</Link><Link className="tab-link" href="/admin/users">Tài khoản</Link><Link className="tab-link" href="/admin/categories">Danh mục</Link></nav>
    <section className="panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>Nội dung</th><th>Người gửi</th><th>Người/kèo được báo cáo</th><th>Trạng thái</th><th></th></tr></thead><tbody>{reports.map((report) => <tr key={report.id}><td><strong>{report.category}</strong><small>{report.description}</small><small>{new Date(report.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</small></td><td>{report.reporter.name}</td><td>{report.targetUser?.name ?? report.activity?.title ?? "—"}</td><td><span className={`status-pill ${report.status === "PENDING" ? "status-pending" : ""}`}>{report.status === "PENDING" ? "Chờ xử lý" : report.status === "RESOLVED" ? "Đã giải quyết" : "Đã bỏ qua"}</span></td><td>{report.status === "PENDING" && <AdminReportAction reportId={report.id} activityId={report.activity?.id} />}</td></tr>)}</tbody></table></div></section>
  </main>;
}
