import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { AdminUserAction } from "@/components/app/admin-actions";
import { getAdminUsers } from "@/lib/services/admin-service";
import { getSession } from "@/lib/server/session";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await getSession(); if (!session) redirect("/sign-in");
  if ((session.user as { role?: string }).role !== "ADMIN") forbidden();
  const params = await searchParams; const q = params.q ?? ""; const users = await getAdminUsers(q);
  return <main id="main-content" className="page-shell"><header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> TÀI KHOẢN CỘNG ĐỒNG</p><h1>Sinh viên</h1><p>Khóa tài khoản sẽ xóa các phiên đăng nhập và xử lý các kèo sắp diễn ra theo quy tắc.</p></header><nav className="tabs" aria-label="Mục quản trị"><Link className="tab-link" href="/admin">Tổng quan</Link><Link className="tab-link" href="/admin/reports">Báo cáo</Link><Link className="tab-link" href="/admin/activities">Kèo</Link><Link className="tab-link active" href="/admin/users">Tài khoản</Link><Link className="tab-link" href="/admin/categories">Danh mục</Link></nav>
    <form className="filter-panel" action="/admin/users" method="get"><label className="filter-search"><span className="sr-only">Tìm sinh viên</span><input name="q" defaultValue={q} placeholder="Tìm theo tên hoặc email…" /></label><button className="button button-primary button-small">Tìm</button></form>
    <section className="panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>Sinh viên</th><th>Trường</th><th>Kèo đã tạo</th><th>Trạng thái</th><th></th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td><strong>{user.name}</strong><small>{user.email}</small></td><td>{user.school?.schoolName ?? "—"}</td><td>{user._count.ownedActivities}</td><td>{user.isLocked ? "Đã khóa" : "Hoạt động"}</td><td><AdminUserAction userId={user.id} locked={user.isLocked} /></td></tr>)}</tbody></table></div></section>
  </main>;
}
