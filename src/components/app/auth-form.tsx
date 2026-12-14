"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Mail, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const registering = mode === "sign-up";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setBusy(true);
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");
    const result = registering
      ? await authClient.signUp.email({ name: String(data.get("name") ?? "").trim(), email, password, callbackURL: "/" })
      : await authClient.signIn.email({ email, password, callbackURL: "/" });
    setBusy(false);
    if (result.error) { setError(result.error.message ?? "Không thể hoàn tất đăng nhập."); return; }
    router.push("/"); router.refresh();
  }

  return <form className="auth-form" onSubmit={submit}>
    {registering && <label className="field"><span>Họ và tên</span><span className="input-wrap"><UserRound size={17} /><input autoComplete="name" name="name" minLength={2} maxLength={120} placeholder="Tên bạn muốn mọi người gọi" required /></span></label>}
    <label className="field"><span>Email sinh viên</span><span className="input-wrap"><Mail size={17} /><input type="email" inputMode="email" autoComplete="email" name="email" spellCheck={false} placeholder="ban@truong.edu.vn" required /></span></label>
    <label className="field"><span>Mật khẩu</span><span className="input-wrap"><KeyRound size={17} /><input type="password" autoComplete={registering ? "new-password" : "current-password"} name="password" minLength={8} placeholder="Ít nhất 8 ký tự" required /></span></label>
    {error && <p className="form-error" role="alert" aria-live="polite">{error}</p>}
    <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Đang xử lý…" : registering ? "Tạo tài khoản" : "Đăng nhập"}<ArrowRight size={17} /></button>
    <p className="auth-switch">{registering ? "Đã có tài khoản?" : "Chưa có tài khoản?"} <Link href={registering ? "/sign-in" : "/sign-up"}>{registering ? "Đăng nhập" : "Đăng ký"}</Link></p>
    {registering && <p className="form-note">Dùng email thuộc tên miền trường đang được hỗ trợ. KèoNè không hiển thị email của bạn công khai.</p>}
  </form>;
}
