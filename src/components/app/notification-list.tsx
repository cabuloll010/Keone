"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";

type Notification = { id: string; message: string; link: string | null; isRead: boolean; createdAt: Date };
export function NotificationList({ notifications }: { notifications: Notification[] }) {
  const router = useRouter();
  async function markAll() { await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) }); router.refresh(); }
  async function markOne(id: string) { await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [id] }) }); }
  return <section className="panel"><div className="panel-head"><div><h2>Thông báo</h2><p className="form-note">Cập nhật về yêu cầu tham gia và các kèo của bạn.</p></div><button className="mini-button" onClick={() => void markAll()}><CheckCheck size={14} /> Đánh dấu đã đọc</button></div>
    {notifications.length ? notifications.map((item) => <Link key={item.id} href={item.link ?? "/notifications"} className="list-row" onClick={() => { if (!item.isRead) void markOne(item.id); }}><span className="board-icon"><Bell size={17} /></span><div className="list-row-main"><strong>{item.message}</strong><small>{new Date(item.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</small></div>{!item.isRead && <span className="detail-status">Mới</span>}</Link>) : <div className="empty-state"><span className="empty-icon"><Bell size={20} /></span><h3>Chưa có thông báo mới</h3><p>Khi có hoạt động trên kèo của bạn, tin nhắn sẽ xuất hiện ở đây.</p></div>}
  </section>;
}
