"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("KèoNè page error", error.digest); }, [error.digest]);
  return <main id="main-content" className="page-shell" style={{ padding: "72px 0" }}><div className="empty-state"><h1>Trang này chưa tải được</h1><p>Kiểm tra kết nối database hoặc thử tải lại sau ít phút.</p><div className="form-actions"><button className="button button-primary button-small" onClick={() => reset()}>Thử lại</button><Link className="button button-secondary button-small" href="/">Về trang chủ</Link></div></div></main>;
}
