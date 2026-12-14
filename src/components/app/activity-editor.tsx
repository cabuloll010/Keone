"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Category = { id: string; name: string };
type Activity = { id: string; title: string; description: string; startTime: Date; area: string; meetingPoint: string; slotsNeeded: number; categoryId: string; approvedCount: number };
export function ActivityEditor({ activity, categories, minimumStart }: { activity: Activity; categories: Category[]; minimumStart: string }) {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const router = useRouter();
  const date = new Date(activity.startTime); const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const values = new FormData(event.currentTarget); const start = new Date(String(values.get("startTime")));
    try {
      const response = await fetch(`/api/activities/${activity.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ categoryId: values.get("categoryId"), title: values.get("title"), description: values.get("description"), startTime: start.toISOString(), area: values.get("area"), meetingPoint: values.get("meetingPoint"), slotsNeeded: Number(values.get("slotsNeeded")) }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Không thể lưu thay đổi.");
      router.push(`/activities/${activity.id}`); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể lưu thay đổi."); }
    finally { setBusy(false); }
  }
  return <form className="panel" onSubmit={submit}><div className="field-grid">
    <label className="field"><span>Danh mục</span><select name="categoryId" defaultValue={activity.categoryId} required>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label className="field"><span>Số người cần</span><input type="number" name="slotsNeeded" min={Math.max(1, activity.approvedCount)} max={100} defaultValue={activity.slotsNeeded} required /><small className="field-hint">Không thể giảm thấp hơn {activity.approvedCount} người đã duyệt.</small></label>
    <label className="field field-full"><span>Tên kèo</span><input name="title" minLength={5} maxLength={200} defaultValue={activity.title} required /></label>
    <label className="field field-full"><span>Mô tả</span><textarea name="description" minLength={15} maxLength={5000} defaultValue={activity.description} required /></label>
    <label className="field"><span>Thời gian</span><input name="startTime" type="datetime-local" min={minimumStart} defaultValue={localDate} required /><small className="field-hint">Nếu đã có người được duyệt, không thể đổi thời gian.</small></label>
    <label className="field"><span>Khu vực</span><input name="area" maxLength={200} defaultValue={activity.area} required /></label>
    <label className="field field-full"><span>Điểm hẹn riêng tư</span><input name="meetingPoint" maxLength={500} defaultValue={activity.meetingPoint} required /><small className="field-hint">Chỉ chủ kèo và người đã được duyệt xem được.</small></label>
  </div>{error && <p className="form-error" role="alert">{error}</p>}<div className="form-actions"><button className="button button-primary" disabled={busy}>{busy ? "Đang lưu…" : "Lưu thay đổi"}</button><Link className="button button-secondary" href={`/activities/${activity.id}`}>Quay lại</Link></div></form>;
}
