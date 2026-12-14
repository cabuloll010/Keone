# KèoNè

Website kết nối và ghép nhóm tham gia hoạt động cho sinh viên. Stack: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, shadcn/ui Base UI, Prisma ORM 7 Code-First, Microsoft SQL Server 2022 Developer và Better Auth MSSQL.

## Yêu cầu

- Node.js 20+ hoặc 22+
- Docker và Docker Compose

## Cài đặt và chạy database

```bash
npm ci
```

Sao chép `.env.example` thành `.env`, sau đó đặt giá trị riêng cho `MSSQL_SA_PASSWORD`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ADMIN_EMAIL` và `ADMIN_PASSWORD`. Không đưa file môi trường lên Git.

Khởi động SQL Server 2022 Developer. Compose giữ dữ liệu trong volume `keone_mssql_data` và tạo database `KeoNe` nếu database chưa tồn tại:

```bash
docker compose up -d
docker compose ps
```

## Prisma Code-First

`prisma/schema.prisma` là nguồn duy nhất định nghĩa cấu trúc database. Migration được lưu lại, review trước khi áp dụng:

```bash
# Sau khi chỉnh schema: tạo và áp dụng migration vào local SQL Server
npm run db:migrate -- --name init

# Generate Prisma Client sau khi migration
npm run db:generate

# Thêm danh mục, tên miền trường và tài khoản admin từ environment
npm run db:seed

# Kiểm tra kết nối, ghi và đọc dữ liệu
npm run db:test

# Tùy chọn
npm run db:studio
```

Trong môi trường triển khai, dùng `npm run db:deploy` để áp dụng migration đã review. Không dùng mock hoặc InMemory database.

## Chạy ứng dụng

```bash
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). `npm run lint`, `npx tsc --noEmit` và `npm run build` dùng để kiểm tra mã nguồn.

## Các luồng chính

- Đăng ký/đăng nhập bằng Better Auth; tài khoản sinh viên cần email thuộc tên miền được hỗ trợ.
- Tìm kèo theo từ khóa, danh mục, khu vực, trường và ngày.
- Tạo, sửa, hủy kèo; xin tham gia, rút, duyệt, từ chối, mời ra và điểm danh.
- Quản lý hồ sơ, thông báo, người bị chặn, báo cáo và lịch sử tham gia/bom kèo.
- Admin xem dashboard, xử lý báo cáo, ẩn kèo, khóa tài khoản và quản lý danh mục.

Luật nghiệp vụ và quyền truy cập được kiểm tra ở server. Điểm hẹn cụ thể và thông tin liên hệ chỉ được trả về cho chủ kèo, người đã được duyệt và admin.

## Triển khai lên Vercel

Vercel cần SQL Server endpoint có thể truy cập qua Internet. SQL Server Docker tại `localhost:1433` chỉ dùng cho phát triển local và Vercel không thể kết nối tới địa chỉ đó.
