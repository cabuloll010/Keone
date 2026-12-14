import Link from "next/link";
import { Search } from "lucide-react";

export default function NotFound() {
  return <main id="main-content" className="page-shell" style={{ padding: "72px 0" }}><div className="empty-state"><span className="empty-icon"><Search size={23} /></span><h1>Không tìm thấy cuộc hẹn</h1><p>Kèo có thể đã bị hủy, ẩn hoặc đường dẫn không còn hợp lệ.</p><Link className="button button-primary button-small" href="/">Về trang khám phá</Link></div></main>;
}
