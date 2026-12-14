import { redirect } from "next/navigation";
import { ProfileEditor } from "@/components/app/profile-editor";
import { getProfile } from "@/lib/services/profile-service";
import { getSession } from "@/lib/server/session";

export default async function ProfilePage() {
  const session = await getSession(); if (!session) redirect("/sign-in");
  const profile = await getProfile(session.user.id); if (!profile) redirect("/sign-in");
  return <main id="main-content" className="page-shell"><header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> HỒ SƠ CỦA BẠN</p><h1>Thông tin cá nhân</h1><p>Chỉ chia sẻ số liên hệ với chủ kèo và thành viên đã được duyệt cùng bạn.</p></header>
    <div className="metric-grid"><div className="metric-card"><span>Lần tham gia</span><strong>{profile.participationsCount}</strong></div><div className="metric-card"><span>Lần bom kèo</span><strong>{profile.bomCount}</strong></div><div className="metric-card"><span>Trường</span><strong style={{ fontSize: 17 }}>{profile.school?.schoolName ?? "Chưa cập nhật"}</strong></div><div className="metric-card"><span>Trạng thái</span><strong style={{ fontSize: 17 }}>{profile.isLocked ? "Đang khóa" : "Hoạt động"}</strong></div></div>
    <ProfileEditor profile={profile} />
  </main>;
}
