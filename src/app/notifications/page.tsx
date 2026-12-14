import { redirect } from "next/navigation";
import { NotificationList } from "@/components/app/notification-list";
import { getNotifications } from "@/lib/services/profile-service";
import { getSession } from "@/lib/server/session";

export default async function NotificationsPage() {
  const session = await getSession(); if (!session) redirect("/sign-in");
  const notifications = await getNotifications(session.user.id);
  return <main id="main-content" className="page-shell"><header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> KHÔNG BỎ LỠ CUỘC HẸN</p><h1>Tin nhắn của bạn</h1></header><NotificationList notifications={notifications} /></main>;
}
