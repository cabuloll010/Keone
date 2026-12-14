"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Flag, LockKeyhole, UserRoundPlus, X } from "lucide-react";

type Props = { activityId: string; ownerId: string; viewerId?: string; requestId?: string | null; requestStatus?: string | null; isOwner: boolean; isAdmin: boolean; isOpen: boolean; registrationOpen: boolean };
export function ActivityControls(props: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const router = useRouter();
  async function run(url: string, method = "POST", body?: unknown) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Thao tác chưa hoàn tất.");
      setMessage("Đã cập nhật."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Thao tác chưa hoàn tất."); }
    finally { setBusy(false); }
  }
  const status = props.requestStatus;
  return <div className="sidebar-actions">
    {!props.viewerId && <a className="button button-primary" href="/sign-in">Đăng nhập để xin tham gia</a>}
    {props.viewerId && !props.isOwner && !status && props.isOpen && <>
      <button className="button button-primary" disabled={busy || !props.registrationOpen} onClick={() => run(`/api/activities/${props.activityId}/join`)}><UserRoundPlus size={17} />{props.registrationOpen ? "Xin tham gia" : "Đã đóng đăng ký"}</button>
      {props.registrationOpen && <p className="form-note">Khi được duyệt, bạn và chủ kèo sẽ thấy số điện thoại hoặc email của nhau.</p>}
    </>}
    {props.viewerId && !props.isOwner && status === "PENDING" && <button className="button button-secondary" disabled={busy} onClick={() => props.requestId && run(`/api/join-requests/${props.requestId}`, "PATCH", { action: "withdraw" })}><X size={16} /> Rút yêu cầu</button>}
    {props.viewerId && !props.isOwner && status === "APPROVED" && props.isOpen && <button className="button button-secondary" disabled={busy} onClick={() => props.requestId && run(`/api/join-requests/${props.requestId}`, "PATCH", { action: "withdraw" })}><X size={16} /> Rút khỏi kèo</button>}
    {props.viewerId && !props.isOwner && <button className="button button-secondary" onClick={() => setReportOpen(!reportOpen)}><Flag size={15} /> Báo cáo kèo</button>}
    {props.viewerId && !props.isOwner && <button className="mini-button" onClick={() => { if (window.confirm("Chặn người này? Kèo và yêu cầu liên quan sẽ được ẩn hoặc đóng.")) void run("/api/blocks", "POST", { userId: props.ownerId }); }}><LockKeyhole size={14} /> Chặn chủ kèo</button>}
    {props.isOwner && props.isOpen && <button className="button button-secondary" disabled={busy} onClick={() => { if (window.confirm("Hủy kèo này? Các yêu cầu đang chờ sẽ bị hủy.")) void run(`/api/activities/${props.activityId}`, "DELETE"); }}><X size={16} /> Hủy kèo</button>}
    {props.isAdmin && <button className="button button-danger" disabled={busy} onClick={() => { if (window.confirm("Ẩn và đóng kèo này?")) void run(`/api/admin/activities/${props.activityId}`, "PATCH", { hidden: true, reason: "Vi phạm quy định cộng đồng" }); }}><LockKeyhole size={16} /> Ẩn kèo</button>}
    {reportOpen && <ReportForm activityId={props.activityId} onClose={() => setReportOpen(false)} />}
    {message && <p className="form-note" role="status" aria-live="polite">{message}</p>}
  </div>;
}

function ReportForm({ activityId, onClose }: { activityId: string; onClose: () => void }) {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const data = new FormData(event.currentTarget);
    const response = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ activityId, category: data.get("category"), description: data.get("description") }) });
    const result = await response.json();
    if (!response.ok) setError(result.error ?? "Không gửi được báo cáo."); else setSent(true);
  }
  if (sent) return <div className="form-success" role="status">Báo cáo đã được gửi. Quản trị viên sẽ xem xét.</div>;
  return <form className="panel" onSubmit={submit}>
    <div className="panel-head"><strong>Báo cáo nội dung</strong><button type="button" className="nav-icon" aria-label="Đóng biểu mẫu" onClick={onClose}><X size={16} /></button></div>
    <label className="field"><span>Lý do</span><select name="category"><option value="UNSAFE_CONTENT">Nội dung không phù hợp</option><option value="SCAM">Vay mượn, đa cấp hoặc bán hàng</option><option value="HARASSMENT">Quấy rối hoặc gây mất an toàn</option><option value="OWNER_NO_SHOW">Chủ kèo không đến</option><option value="OTHER">Lý do khác</option></select></label>
    <label className="field" style={{ marginTop: 10 }}><span>Mô tả</span><textarea name="description" minLength={10} maxLength={3000} required placeholder="Mô tả điều bạn gặp phải…" /></label>
    {error && <p className="form-error">{error}</p>}<button className="button button-primary button-small" type="submit">Gửi báo cáo</button>
  </form>;
}

export function OwnerRequestActions({ requestId, status, isUpcoming, attendanceStatus }: { requestId: string; status: string; isUpcoming: boolean; attendanceStatus: string }) {
  const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false); const router = useRouter();
  async function run(action: string, attendance?: string) {
    setBusy(true); setMessage("");
    try { const response = await fetch(`/api/join-requests/${requestId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(attendance ? { action, status: attendance } : { action }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); setMessage("Đã cập nhật."); router.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Không thể cập nhật."); }
    finally { setBusy(false); }
  }
  return <div className="participant-actions">
    {status === "PENDING" && <><button className="mini-button" disabled={busy} onClick={() => run("approve")}>Duyệt</button><button className="mini-button" disabled={busy} onClick={() => run("reject")}>Từ chối</button></>}
    {status === "APPROVED" && isUpcoming && <button className="mini-button" disabled={busy} onClick={() => run("remove")}>Mời ra</button>}
    {status === "APPROVED" && !isUpcoming && attendanceStatus === "UNMARKED" && <><button className="mini-button" disabled={busy} onClick={() => run("attendance", "PRESENT")}>Có mặt</button><button className="mini-button" disabled={busy} onClick={() => run("attendance", "ABSENT")}>Vắng</button></>}
    {message && <span className="sr-only" aria-live="polite">{message}</span>}
  </div>;
}
