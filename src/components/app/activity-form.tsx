"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, UsersRound } from "lucide-react";
import Link from "next/link";

type Category = { id: string; name: string };
export function ActivityForm({ categories, minDate }: { categories: Category[]; minDate: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const values = new FormData(event.currentTarget);
    const startTime = new Date(String(values.get("startTime")));
    if (Number.isNaN(startTime.getTime())) { setBusy(false); setError("Chọn thời gian hợp lệ."); return; }
    try {
      const response = await fetch("/api/activities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        categoryId: values.get("categoryId"), title: values.get("title"), description: values.get("description"), startTime: startTime.toISOString(), area: values.get("area"), meetingPoint: values.get("meetingPoint"), slotsNeeded: Number(values.get("slotsNeeded")),
      }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Không thể đăng kèo.");
      router.push(`/activities/${result.activity.id}`); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể đăng kèo."); }
    finally { setBusy(false); }
  }
  return <form className="panel" onSubmit={submit}>
    <div className="panel-head"><div><h2>Thông tin cuộc hẹn</h2><p className="form-note">Điểm hẹn cụ thể chỉ hiện với chủ kèo và người đã được duyệt.</p></div></div>
    <div className="field-grid">
      <label className="field"><span>Danh mục</span><select name="categoryId" required defaultValue=""><option value="" disabled>Chọn hoạt động</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className="field"><span>Số người cần tìm</span><span className="input-wrap"><UsersRound size={16} /><input name="slotsNeeded" type="number" min={1} max={100} defaultValue={2} required /></span><small className="field-hint">Không tính bạn là chủ kèo.</small></label>
      <label className="field field-full"><span>Tên kèo</span><input name="title" minLength={5} maxLength={200} placeholder="Ví dụ: Đánh cầu lông sau giờ học" required /></label>
      <label className="field field-full"><span>Mô tả</span><textarea name="description" minLength={15} maxLength={5000} placeholder="Chia sẻ lịch trình, trình độ hoặc điều mọi người nên biết…" required /><small className="field-hint">Không đăng nội dung vay mượn, đa cấp, bán hàng hoặc yêu cầu đặt cọc.</small></label>
      <label className="field"><span>Thời gian bắt đầu</span><span className="input-wrap"><CalendarDays size={16} /><input name="startTime" type="datetime-local" min={minDate} required /></span><small className="field-hint">Cách hiện tại ít nhất 3 tiếng.</small></label>
      <label className="field"><span>Khu vực</span><span className="input-wrap"><MapPin size={16} /><input name="area" maxLength={200} placeholder="Quận 10, Thủ Đức…" required /></span><small className="field-hint">Khu vực sẽ hiển thị công khai.</small></label>
      <label className="field field-full"><span>Điểm hẹn cụ thể</span><input name="meetingPoint" maxLength={500} placeholder="Tên quán, sân hoặc địa chỉ gặp…" required /><small className="field-hint">Chỉ người được duyệt mới xem được. Hãy ưu tiên nơi công cộng.</small></label>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-actions"><button className="button button-primary" disabled={busy}>{busy ? "Đang đăng…" : "Đăng kèo"}</button><Link href="/" className="button button-secondary"><ArrowLeft size={16} /> Quay lại</Link></div>
  </form>;
}
