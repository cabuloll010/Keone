import Link from "next/link";
import { Bell, Plus, Shield, Compass } from "lucide-react";
import { getSession } from "@/lib/server/session";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "./sign-out-button";

export async function SiteHeader() {
  const session = await getSession();
  const user = session?.user as ({ id: string; name: string; role?: string } | undefined);
  const unread = user ? await prisma.notification.count({ where: { userId: user.id, isRead: false } }) : 0;
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand" aria-label="KèoNè, về trang chủ">
          <span className="brand-mark">k<span>n</span></span>
          <span>KèoNè</span>
        </Link>
        <nav className="main-nav" aria-label="Điều hướng chính">
          <Link href="/" className="nav-link"><Compass size={16} /> Khám phá</Link>
          {user && <Link href="/my-activities" className="nav-link">Kèo của tôi</Link>}
        </nav>
        <div className="header-actions">
          {user ? <>
            <Link href="/activities/new" className="button button-primary button-small"><Plus size={16} /> Đăng kèo</Link>
            <Link href="/notifications" className="nav-icon" aria-label={`Thông báo${unread ? `, ${unread} chưa đọc` : ""}`}>
              <Bell size={19} />{unread > 0 && <span className="notification-dot">{unread > 9 ? "9+" : unread}</span>}
            </Link>
            {user.role === "ADMIN" && <Link href="/admin" className="nav-icon" aria-label="Quản trị" title="Quản trị"><Shield size={18} /></Link>}
            <Link href="/profile" className="profile-chip"><span className="avatar-dot">{user.name?.slice(0, 1).toUpperCase() ?? "K"}</span><span className="profile-name">{user.name}</span></Link>
            <SignOutButton />
          </> : <>
            <Link href="/sign-in" className="nav-link">Đăng nhập</Link>
            <Link href="/sign-up" className="button button-primary button-small">Tạo tài khoản</Link>
          </>}
        </div>
      </div>
    </header>
  );
}
