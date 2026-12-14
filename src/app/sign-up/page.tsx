import { redirect } from "next/navigation";
import Link from "next/link";
import { AuthForm } from "@/components/app/auth-form";
import { getSession } from "@/lib/server/session";

export default async function SignUpPage() {
  if (await getSession()) redirect("/");
  return <main id="main-content" className="auth-layout"><aside className="auth-aside"><Link className="brand" href="/"><span className="brand-mark">k<span>n</span></span><span>KèoNè</span></Link><div><h1>Đừng để ý tưởng vui nằm mãi trong nhóm chat.</h1><p>Rủ người mới, tìm nhóm hợp gu và hẹn nhau ngoài đời.</p></div><span className="auth-aside-bottom">Cộng đồng sinh viên, bắt đầu từ trường bạn.</span></aside><section className="auth-main"><div className="auth-box"><p className="eyebrow"><span className="eyebrow-mark" /> BẮT ĐẦU TỪ MỘT LỜI RỦ</p><h2>Tạo tài khoản</h2><p>Đăng ký bằng email thuộc tên miền trường được hỗ trợ.</p><AuthForm mode="sign-up" /></div></section></main>;
}
