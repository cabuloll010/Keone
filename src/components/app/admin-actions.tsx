"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Ban, Check, EyeOff, Unlock } from "lucide-react";

export function AdminReportAction({ reportId, activityId }: { reportId: string; activityId?: string | null }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const router = useRouter();
  async function resolve(confirmed: boolean) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/reports/${reportId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: confirmed ? "RESOLVED" : "DISMISSED", confirmed, note: confirmed ? "Đã xem xét theo báo cáo." : "Không đủ căn cứ xác nhận." }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error); setMessage("Đã xử lý báo cáo."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Không thể xử lý báo cáo."); }
    finally { setBusy(false); }
  }
  async function hide() {
    if (!activityId || !window.confirm("Ẩn và đóng kèo này?")) return;
    setBusy(true);
    try { const response = await fetch(`/api/admin/activities/${activityId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hidden: true, reason: "Đã xác nhận vi phạm" }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); router.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Không thể ẩn kèo."); }
    finally { setBusy(false); }
  }
  return <div className="admin-actions"><button className="mini-button" disabled={busy} onClick={() => void resolve(true)}><Check size={13} /> Xác nhận</button><button className="mini-button" disabled={busy} onClick={() => void resolve(false)}><Ban size={13} /> Bỏ qua</button>{activityId && <button className="mini-button" disabled={busy} onClick={() => void hide()}><EyeOff size={13} /> Ẩn kèo</button>}{message && <span role="status" aria-live="polite">{message}</span>}</div>;
}

export function AdminUserAction({ userId, locked }: { userId: string; locked: boolean }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const router = useRouter();
  async function toggle() {
    setBusy(true); setMessage("");
    try { const response = await fetch(`/api/admin/users/${userId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locked: !locked, reason: "Tài khoản vi phạm quy định cộng đồng" }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); setMessage(locked ? "Đã mở khóa." : "Đã khóa và đăng xuất tài khoản."); router.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Không thể cập nhật tài khoản."); }
    finally { setBusy(false); }
  }
  return <div><button className="mini-button" disabled={busy} onClick={() => void toggle()}>{locked ? <><Unlock size={13} /> Mở khóa</> : <><Ban size={13} /> Khóa</>}</button>{message && <span className="sr-only" role="status">{message}</span>}</div>;
}

export function AdminActivityVisibility({ activityId, hidden }: { activityId: string; hidden: boolean }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const router = useRouter();
  async function toggle() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/activities/${activityId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hidden: !hidden, reason: "Vi phạm quy định cộng đồng" }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error); setMessage(hidden ? "Đã hiện lại kèo." : "Đã ẩn kèo."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Không thể cập nhật kèo."); }
    finally { setBusy(false); }
  }
  return <div><button className="mini-button" disabled={busy} onClick={() => void toggle()}>{hidden ? "Khôi phục" : "Ẩn kèo"}</button>{message && <span className="sr-only" role="status">{message}</span>}</div>;
}

export function CategoryManager({ categories }: { categories: { id: string; name: string; slug: string; isActive: boolean; _count: { activities: number } }[] }) {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const router = useRouter();
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); const data = new FormData(event.currentTarget);
    try { const response = await fetch("/api/admin/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: data.get("name"), slug: String(data.get("slug")).trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); event.currentTarget.reset(); router.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể thêm danh mục."); }
    finally { setBusy(false); }
  }
  async function toggle(category: (typeof categories)[number]) {
    setBusy(true); setError("");
    try { const response = await fetch("/api/admin/categories", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...category, isActive: !category.isActive }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); router.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật danh mục."); }
    finally { setBusy(false); }
  }
  return <><form className="panel" onSubmit={add}><div className="panel-head"><div><h2>Thêm danh mục</h2><p className="form-note">Danh mục không thể xóa khi đã có kèo tham chiếu.</p></div></div><div className="field-grid"><label className="field"><span>Tên danh mục</span><input name="name" maxLength={100} required placeholder="Ví dụ: Dã ngoại…" /></label><label className="field"><span>Đường dẫn</span><input name="slug" pattern="[a-z0-9-]+" maxLength={100} required placeholder="da-ngoai" /></label></div>{error && <p className="form-error">{error}</p>}<div className="form-actions"><button className="button button-primary button-small" disabled={busy}>Thêm danh mục</button></div></form>
  <section className="panel"><h2>Danh mục hiện có</h2><div className="table-wrap"><table className="data-table"><thead><tr><th>Tên</th><th>Đường dẫn</th><th>Số kèo</th><th>Trạng thái</th><th></th></tr></thead><tbody>{categories.map((category) => <tr key={category.id}><td>{category.name}</td><td>{category.slug}</td><td>{category._count.activities}</td><td>{category.isActive ? "Đang dùng" : "Đã tắt"}</td><td><button className="mini-button" disabled={busy} onClick={() => void toggle(category)}>{category.isActive ? "Tắt" : "Bật"}</button></td></tr>)}</tbody></table></div></section></>;
}
