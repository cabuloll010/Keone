import { forbidden, notFound, redirect } from "next/navigation";
import { ActivityEditor } from "@/components/app/activity-editor";
import { prisma } from "@/lib/prisma";
import { getActiveCategories } from "@/lib/services/activity-service";
import { getSession } from "@/lib/server/session";
import { getCurrentTime } from "@/lib/domain/clock";

export default async function EditActivityPage({ params }: { params: Promise<{ activityId: string }> }) {
  const session = await getSession(); if (!session) redirect("/sign-in");
  const { activityId } = await params;
  const [activity, categories] = await Promise.all([prisma.activity.findUnique({ where: { id: activityId } }), getActiveCategories()]);
  if (!activity) notFound();
  if (activity.ownerId !== session.user.id) forbidden();
  if (activity.status !== "OPEN" || activity.isHidden) notFound();
  const minimum = new Date(getCurrentTime().getTime() + 3 * 3600000); const minimumStart = new Date(minimum.getTime() - minimum.getTimezoneOffset() * 60000).toISOString().slice(0,16);
  return <main id="main-content" className="page-shell"><header className="page-heading"><p className="eyebrow"><span className="eyebrow-mark" /> CẬP NHẬT CUỘC HẸN</p><h1>Chỉnh sửa kèo</h1><p>Những thay đổi quan trọng sẽ bị giới hạn sau khi có thành viên được duyệt.</p></header><ActivityEditor activity={activity} categories={categories} minimumStart={minimumStart} /></main>;
}
