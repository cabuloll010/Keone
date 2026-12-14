import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function ForbiddenPage() {
  return (
    <main id="main-content" className="page-shell" style={{ padding: "72px 0" }}>
      <div className="empty-state">
        <span className="empty-icon">
          <ShieldAlert size={23} />
        </span>
        <h1>403 · Không có quyền truy cập</h1>
        <p>Bạn không có quyền xem hoặc thao tác trên trang này. Nếu cần hỗ trợ, hãy quay về trang khám phá.</p>
        <div className="form-actions">
          <Link className="button button-primary button-small" href="/">
            Về trang khám phá
          </Link>
          <Link className="button button-secondary button-small" href="/my-activities">
            Kèo của tôi
          </Link>
        </div>
      </div>
    </main>
  );
}
