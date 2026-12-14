import Link from "next/link";
import { CalendarDays, MapPin, UsersRound } from "lucide-react";
import { formatVietnamDateTime } from "@/lib/domain/time";

type ActivityCardProps = {
  activity: {
    id: string; title: string; description: string; startTime: Date;
    area: string; slotsNeeded: number; approvedCount: number;
    category: { name: string }; owner: { name: string; school?: { schoolName: string } | null };
  };
};

export function ActivityCard({ activity }: ActivityCardProps) {
  const remaining = Math.max(0, activity.slotsNeeded - activity.approvedCount);
  return (
    <article className="activity-card">
      <Link href={`/activities/${activity.id}`} className="card-main-link" aria-label={`Xem kèo ${activity.title}`}>
        <div className="card-topline"><span className="category-pill">{activity.category.name}</span><span className={remaining ? "slots-label" : "slots-label slots-full"}><UsersRound size={14} /> {remaining ? `Còn ${remaining} chỗ` : "Đã đủ người"}</span></div>
        <h3>{activity.title}</h3>
        <p className="card-description">{activity.description}</p>
        <div className="card-details">
          <span><CalendarDays size={15} />{formatVietnamDateTime(activity.startTime)}</span>
          <span><MapPin size={15} />{activity.area}</span>
        </div>
      </Link>
      <div className="card-footer"><div className="owner-avatar">{activity.owner.name.slice(0, 1).toUpperCase()}</div><div><strong>{activity.owner.name}</strong><small>{activity.owner.school?.schoolName ?? "Sinh viên KèoNè"}</small></div><Link href={`/activities/${activity.id}`} className="card-arrow" aria-label={`Mở kèo ${activity.title}`}>↗</Link></div>
    </article>
  );
}
