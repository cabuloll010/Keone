import { redirect } from "next/navigation";
import { ActivityForm } from "@/components/app/activity-form";
import { getActiveCategories } from "@/lib/services/activity-service";
import { getSession } from "@/lib/server/session";
import { getCurrentTime } from "@/lib/domain/clock";

export default async function NewActivityPage() {
  if (!(await getSession())) redirect("/sign-in");
  const categories = await getActiveCategories();
  const minDate = new Date(getCurrentTime().getTime() + 3 * 60 * 60 * 1000);
  const localMinDate = new Date(minDate.getTime() - minDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return <main id="main-content" className="page-shell"><header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> MỞ LỜI RỦ</p><h1>Tạo một kèo mới</h1><p>Chia sẻ kế hoạch rõ ràng để mọi người biết mình sẽ cùng làm gì.</p></header><ActivityForm categories={categories} minDate={localMinDate} /></main>;
}
