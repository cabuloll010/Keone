import { redirect } from "next/navigation";
import Link from "next/link";
import { AuthForm } from "@/components/app/auth-form";
import { getSession } from "@/lib/server/session";

export default async function SignInPage() {
  if (await getSession()) redirect("/");
  return <main id="main-content" className="auth-layout"><aside className="auth-aside"><Link className="brand" href="/"><span className="brand-mark">k<span>n</span></span><span>KèoNè</span></Link><div><h1>Cuộc hẹn tiếp theo đang chờ bạn.</h1><p>Đăng nhập để gặp những người cùng sở thích quanh trường.</p></div><span className="auth-aside-bottom">Đi cùng nhau, vui hơn một chút.</span></aside><section className="auth-main"><div className="auth-box"><p className="eyebrow"><span className="eyebrow-mark" /> CHÀO BẠN QUAY LẠI</p><h2>Đăng nhập</h2><p>Dùng email và mật khẩu KèoNè của bạn.</p><AuthForm mode="sign-in" /></div></section></main>;
}
