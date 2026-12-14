import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { SiteHeader } from "@/components/app/site-header";

export const metadata: Metadata = {
  title: "KèoNè — Tìm bạn đồng hành cho mọi cuộc hẹn",
  description: "Tạo kèo, tìm nhóm và cùng sinh viên tham gia những hoạt động bạn thích.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <body className="min-h-full flex flex-col">
        <a className="sr-only focus:not-sr-only" href="#main-content">Bỏ qua điều hướng</a>
        <Suspense fallback={<header className="site-header" aria-hidden="true"><div className="header-inner" /></header>}><SiteHeader /></Suspense>
        <Suspense fallback={<main id="main-content" className="page-shell"><div className="empty-state"><span className="empty-icon" /><p>Đang mở trang…</p></div></main>}>
          {children}
        </Suspense>
        <footer className="site-footer"><div className="page-shell footer-inner"><span>© 2026 KèoNè · Hẹn gặp nhau ở nơi công cộng nhé.</span><span>Đi cùng nhau, vui hơn một chút.</span></div></footer>
      </body>
    </html>
  );
}
