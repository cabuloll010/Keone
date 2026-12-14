"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type Profile = { id: string; name: string; email: string; phoneNumber: string | null; studentCode: string | null; faculty: string | null; studyYear: number | null; blocks: { id: string; name: string; createdAt: Date }[] };
export function ProfileEditor({ profile }: { profile: Profile }) {
  const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    const data = new FormData(event.currentTarget);
    const year = String(data.get("studyYear") ?? "");
    try {
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: data.get("name"), phoneNumber: data.get("phoneNumber") || null, studentCode: data.get("studentCode") || null, faculty: data.get("faculty") || null, studyYear: year ? Number(year) : null }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Không thể lưu hồ sơ.");
      setMessage("Đã lưu hồ sơ."); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể lưu hồ sơ."); }
    finally { setBusy(false); }
  }
  async function unblock(userId: string) {
    const response = await fetch("/api/blocks", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId }) });
    if (response.ok) router.refresh(); else setError("Không thể bỏ chặn lúc này.");
  }
  return <>
    <form className="panel" onSubmit={submit}><div className="panel-head"><div><h2>Thông tin của bạn</h2><p className="form-note">Email trường dùng để đăng nhập và không xuất hiện trên hồ sơ công khai.</p></div><UserRound size={20} /></div>
      <div className="field-grid"><label className="field"><span>Họ và tên</span><input name="name" autoComplete="name" maxLength={120} defaultValue={profile.name} required /></label><label className="field"><span>Email sinh viên</span><input type="email" value={profile.email} disabled /></label><label className="field"><span>Số điện thoại</span><input type="tel" inputMode="tel" autoComplete="tel" name="phoneNumber" maxLength={32} defaultValue={profile.phoneNumber ?? ""} placeholder="Số điện thoại của bạn…" /></label><label className="field"><span>Mã sinh viên</span><input name="studentCode" maxLength={64} defaultValue={profile.studentCode ?? ""} placeholder="Mã sinh viên…" /></label><label className="field"><span>Khoa</span><input name="faculty" maxLength={150} defaultValue={profile.faculty ?? ""} placeholder="Tên khoa…" /></label><label className="field"><span>Năm học</span><select name="studyYear" defaultValue={profile.studyYear ?? ""}><option value="">Chưa cập nhật</option>{[1,2,3,4,5,6,7,8].map((year) => <option key={year} value={year}>Năm {year}</option>)}</select></label></div>
      {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status" aria-live="polite">{message}</p>}<div className="form-actions"><button className="button button-primary" disabled={busy}>{busy ? "Đang lưu…" : "Lưu hồ sơ"}</button></div>
    </form>
    <section className="panel"><div className="panel-head"><div><h2>Người bạn đã chặn</h2><p className="form-note">Hai bên sẽ không thấy kèo của nhau.</p></div><LockKeyhole size={19} /></div>
      {profile.blocks.length ? profile.blocks.map((blocked) => <div className="list-row" key={blocked.id}><span className="owner-avatar">{blocked.name.slice(0,1).toUpperCase()}</span><div className="list-row-main"><strong>{blocked.name}</strong><small>Đã chặn ngày {new Date(blocked.createdAt).toLocaleDateString("vi-VN")}</small></div><button className="mini-button" onClick={() => void unblock(blocked.id)}>Bỏ chặn</button></div>) : <p className="form-note">Bạn chưa chặn người dùng nào.</p>}
    </section>
    <PasswordForm />
  </>;
}

function PasswordForm() {
  const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const form = event.currentTarget;
    const data = new FormData(form); const currentPassword = String(data.get("currentPassword")); const newPassword = String(data.get("newPassword"));
    if (newPassword !== String(data.get("confirmPassword"))) { setBusy(false); setError("Mật khẩu mới chưa khớp."); return; }
    const result = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
    setBusy(false);
    if (result.error) setError(result.error.message ?? "Không thể đổi mật khẩu.");
    else { form.reset(); setMessage("Đã đổi mật khẩu và đăng xuất các phiên khác."); }
  }
  return <form className="panel" onSubmit={submit}><div className="panel-head"><div><h2>Đổi mật khẩu</h2><p className="form-note">Các phiên đăng nhập khác sẽ được đăng xuất sau khi đổi.</p></div><LockKeyhole size={19} /></div><div className="field-grid"><label className="field"><span>Mật khẩu hiện tại</span><input type="password" name="currentPassword" autoComplete="current-password" required /></label><span /><label className="field"><span>Mật khẩu mới</span><input type="password" name="newPassword" autoComplete="new-password" minLength={8} required /></label><label className="field"><span>Nhập lại mật khẩu mới</span><input type="password" name="confirmPassword" autoComplete="new-password" minLength={8} required /></label></div>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status" aria-live="polite">{message}</p>}<div className="form-actions"><button className="button button-secondary" disabled={busy}>{busy ? "Đang đổi…" : "Đổi mật khẩu"}</button></div></form>;
}
