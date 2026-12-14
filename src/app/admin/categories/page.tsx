import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { CategoryManager } from "@/components/app/admin-actions";
import { getAdminCategories } from "@/lib/services/admin-service";
import { getSession } from "@/lib/server/session";

export default async function AdminCategoriesPage() {
  const session = await getSession(); if (!session) redirect("/sign-in");
  if ((session.user as { role?: string }).role !== "ADMIN") forbidden();
  const categories = await getAdminCategories();
  return <main id="main-content" className="page-shell"><header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> KHÁM PHÁ CÓ TRẬT TỰ</p><h1>Danh mục hoạt động</h1><p>Giữ các nhóm hoạt động dễ tìm. Danh mục đã có kèo sẽ được tắt thay vì xóa.</p></header><nav className="tabs" aria-label="Mục quản trị"><Link className="tab-link" href="/admin">Tổng quan</Link><Link className="tab-link" href="/admin/reports">Báo cáo</Link><Link className="tab-link" href="/admin/activities">Kèo</Link><Link className="tab-link" href="/admin/users">Tài khoản</Link><Link className="tab-link active" href="/admin/categories">Danh mục</Link></nav><CategoryManager categories={categories} /></main>;
}
