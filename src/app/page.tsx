import Link from "next/link";
import { Search, Sparkles, UsersRound } from "lucide-react";
import { ActivityCard } from "@/components/app/activity-card";
import { getActivityFeed, getActiveCategories } from "@/lib/services/activity-service";
import { getSession } from "@/lib/server/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const session = await getSession();
  const query = first(params.q) ?? "";
  const categoryId = first(params.category) ?? "";
  const area = first(params.area) ?? "";
  const school = first(params.school) ?? "";
  const date = first(params.date) ?? "";
  const [activities, categories] = await Promise.all([
    getActivityFeed({ query, categoryId, area, school, date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00.000Z`) : undefined, viewerId: session?.user.id }),
    getActiveCategories(),
  ]);
  return (
    <main id="main-content" className="home-page page-shell">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-mark" /> HẸN NHAU Ở KÈO NÈ</p>
          <h1 id="hero-title">Một cuộc hẹn hay,<br />bắt đầu từ <em>một lời rủ.</em></h1>
          <p>Tìm người học chung, đánh một trận cầu lông hay đi ăn tối. Kèo hợp gu, bạn hợp nhóm.</p>
          <div className="hero-actions">
            <a href="#danh-sach-keo" className="button button-primary"><Search size={17} /> Tìm một cuộc hẹn</a>
            <span className="hero-note">Dành cho sinh viên · Không phí tham gia</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-board">
            <div className="board-heading"><span>Những kèo đang mở</span><span className="live-mark">Đang rủ</span></div>
            <div className="board-activity"><span className="board-icon">⌁</span><span><strong>Đánh cầu sau giờ học</strong><small>Hôm nay · Quận 10 · còn 2 chỗ</small></span></div>
            <div className="board-activity"><span className="board-icon orange">✳</span><span><strong>Ôn đồ án bên ly cà phê</strong><small>Thứ bảy · Thủ Đức · còn 1 chỗ</small></span></div>
            <div className="board-activity"><span className="board-icon">↗</span><span><strong>Ăn tối quanh trường</strong><small>Chủ nhật · Bình Thạnh · còn 3 chỗ</small></span></div>
            <span className="board-stamp">CÙNG<br />ĐI NÈ</span>
          </div>
        </div>
      </section>

      <section id="danh-sach-keo" aria-labelledby="list-title">
        <div className="section-head">
          <div><h2 id="list-title">Kèo đang tìm đồng đội</h2><p>Một nhóm mới có thể bắt đầu từ đây.</p></div>
          {session?.user ? <Link href="/activities/new" className="button button-secondary button-small"><Sparkles size={15} /> Đăng kèo của bạn</Link> : <Link href="/sign-up" className="button button-secondary button-small"><UsersRound size={15} /> Tham gia KèoNè</Link>}
        </div>
        <form className="filter-panel" action="/" method="get" role="search">
          <label className="filter-search"><Search size={17} /><span className="sr-only">Tìm theo tên kèo, mô tả</span><input name="q" defaultValue={query} placeholder="Bạn muốn làm gì?" /></label>
          <select className="filter-select" name="category" aria-label="Lọc theo danh mục" defaultValue={categoryId}><option value="">Tất cả danh mục</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
          <input className="filter-input" name="area" defaultValue={area} placeholder="Khu vực" aria-label="Lọc theo khu vực" />
          <input className="filter-input" name="school" defaultValue={school} placeholder="Tên trường" aria-label="Lọc theo trường" />
          <input className="filter-input" type="date" name="date" defaultValue={date} aria-label="Lọc theo ngày" />
          <button className="button button-primary button-small" type="submit">Tìm kèo</button>
        </form>
        {activities.length ? <div className="activity-grid">{activities.map((activity) => <ActivityCard key={activity.id} activity={activity} />)}</div> : <div className="empty-state"><span className="empty-icon"><Search size={22} /></span><h3>Chưa có kèo khớp tìm kiếm</h3><p>Thử đổi bộ lọc, hoặc mở lời rủ đầu tiên để mọi người cùng tham gia.</p><Link className="button button-primary button-small" href={session?.user ? "/activities/new" : "/sign-up"}>{session?.user ? "Tạo kèo mới" : "Tạo tài khoản"}</Link></div>}
        {categories.length > 0 && <div className="category-strip" aria-label="Danh mục hoạt động">{categories.map((category) => <Link className="category-link" key={category.id} href={`/?category=${encodeURIComponent(category.id)}#danh-sach-keo`}>{category.name}</Link>)}</div>}
      </section>
    </main>
  );
}
