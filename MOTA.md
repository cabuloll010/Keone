# Mô tả dự án: KèoNè

Đồ án môn Lập trình web · Sinh viên: [Họ tên, MSSV] · 13/12/2026

## Giới thiệu

**Tên đề tài:** Xây dựng website kết nối và ghép nhóm tham gia hoạt động cho sinh viên.

Sinh viên thường thiếu người để học nhóm, chơi thể thao, đi ăn hay đi chung xe. Bài đăng trên các nhóm mạng xã hội dễ bị trôi và khó lọc. KèoNè là nơi để đăng kèo, tìm kèo và chốt đủ người.

## Mục tiêu và đối tượng

- Giúp sinh viên tìm được kèo phù hợp theo loại hoạt động, thời gian và khu vực.
- Giúp chủ kèo quản lý người tham gia rõ ràng.
- Hạn chế rủi ro khi gặp người lạ.

Người dùng gồm **sinh viên** (tạo và tham gia kèo) và **quản trị viên** (quản lý danh mục, xử lý vi phạm).

## Chức năng chính

**Sinh viên**

- Đăng ký bằng email thuộc tên miền trường được hỗ trợ, đăng nhập, đổi mật khẩu, cập nhật hồ sơ.
- Tạo, sửa, huỷ kèo: tên, mô tả, danh mục, thời gian, khu vực, điểm hẹn, số người cần.
- Tìm và lọc kèo theo danh mục, ngày, trường hoặc khu vực.
- Xin tham gia hoặc rút khỏi kèo; chủ kèo duyệt, từ chối hoặc mời thành viên ra.
- Quản lý kèo cá nhân: kèo đã tạo, kèo đã xin và lịch sử tham gia.
- Nhận thông báo trong web khi có yêu cầu mới, được duyệt, bị từ chối, bị mời ra, có người rút hoặc kèo bị huỷ.
- Báo cáo, chặn và bỏ chặn người dùng.

**Quản trị viên**

- Quản lý danh mục: thể thao, học tập, ăn uống, giải trí, đi lại.
- Xem và xử lý báo cáo, sửa điểm danh sai, ẩn và khôi phục kèo, khoá và mở khoá tài khoản.
- Dashboard cơ bản: tổng sinh viên, tổng kèo, kèo đang mở, kèo hoàn thành, báo cáo chờ xử lý.

## Phân quyền

| Đối tượng | Được làm |
| --- | --- |
| Khách chưa đăng nhập | Xem và lọc danh sách kèo, đăng ký, đăng nhập |
| Sinh viên | Tạo kèo, xin tham gia, báo cáo, chặn |
| Chủ kèo | Sửa, huỷ, duyệt, mời ra và điểm danh kèo của mình |
| Người được duyệt | Xem điểm hẹn và liên hệ của chủ kèo; chủ kèo cũng thấy liên hệ của họ |
| Quản trị viên | Quản lý danh mục, xử lý báo cáo, ẩn kèo, khoá tài khoản |

Tài khoản quản trị được tạo sẵn khi khởi tạo database.

## Màn hình

1. Trang chủ: danh sách kèo, ô tìm kiếm và bộ lọc.
2. Đăng ký và đăng nhập.
3. Chi tiết kèo: thông tin, số chỗ còn lại, nút xin tham gia.
4. Tạo và sửa kèo.
5. Kèo của tôi: đã tạo, đã xin, lịch sử.
6. Quản lý một kèo: duyệt yêu cầu, điểm danh, huỷ kèo.
7. Hồ sơ: thông tin, số lần tham gia và bom kèo, danh sách chặn. Chuông thông báo nằm trên mọi trang.
8. Quản trị: danh mục, báo cáo, kèo, tài khoản.

## Luồng sử dụng chính

1. Chủ kèo đăng nhập và tạo kèo.
2. Sinh viên khác tìm thấy kèo và gửi yêu cầu tham gia.
3. Chủ kèo duyệt yêu cầu.
4. Người được duyệt xem được điểm hẹn và thông tin liên hệ.
5. Duyệt đủ người thì kèo chuyển sang Đủ người, không duyệt thêm.
6. Sau kèo, chủ kèo đánh dấu ai đã đến.

## Trạng thái kèo và quy tắc bom kèo

| Trạng thái | Khi nào |
| --- | --- |
| Đang mở (Open) | Còn chỗ và chưa tới giờ hẹn; trong 2 tiếng cuối hiện Đóng đăng ký |
| Đủ người (Full) | Đã duyệt đủ số người; có người rút thì mở lại |
| Hoàn thành (Completed) | Đã qua giờ hẹn và có người được duyệt; không có ai thì ghi Đã kết thúc, không tính hoàn thành |
| Đã huỷ (Cancelled) | Chủ kèo huỷ trước giờ hẹn |

- Rút yêu cầu đang chờ, hoặc rút trước giờ hẹn ít nhất 2 tiếng, thì không bị tính.
- Đã được duyệt mà rút trong vòng 2 tiếng, hoặc bị đánh dấu vắng mặt, thì tính 1 lần bom kèo.
- Chủ kèo huỷ trong vòng 2 tiếng khi đã có người được duyệt cũng bị tính 1 lần.
- Bị mời ra khỏi kèo, hoặc kèo bị admin huỷ, thì không bị tính.
- Người bị ghi vắng được báo cáo trong 72 giờ sau khi chốt điểm danh; admin được sửa kết quả.
- Chủ kèo không đến: admin xác nhận báo cáo thì mới tính, mỗi kèo chỉ tính 1 lần và điểm danh của kèo đó bị vô hiệu.

## Quy tắc nghiệp vụ

- Số người cần không tính chủ kèo, tối thiểu là 1; giờ hẹn phải sau lúc tạo ít nhất 3 tiếng.
- Chủ kèo không tự xin kèo của mình. Mỗi người chỉ gửi một yêu cầu cho mỗi kèo; đã rút hoặc bị mời ra thì không xin lại.
- Chỉ xin tham gia và duyệt được khi kèo còn chỗ và còn ít nhất 2 tiếng trước giờ hẹn; sau mốc đó kèo hiện Đóng đăng ký.
- Sửa, huỷ, rút và mời ra chỉ làm được trước giờ hẹn.
- Rút trong 15 phút kể từ lúc được duyệt thì không tính bom kèo.
- Duyệt, rút và mời ra cập nhật số người đã duyệt trong một transaction, dùng optimistic concurrency (`version`) để không vượt số chỗ.
- Yêu cầu chưa duyệt sẽ hết hiệu lực khi hết hạn duyệt. Chủ kèo huỷ kèo thì yêu cầu đang chờ bị huỷ, yêu cầu đã duyệt giữ lại làm lịch sử.
- Đã duyệt người thì không đổi được giờ, khu vực, điểm hẹn, danh mục và không giảm số chỗ dưới số đã duyệt.
- Chủ kèo điểm danh trong 48 giờ kể từ giờ hẹn; hết hạn thì chốt, ai chưa điểm danh tính là đã đến.
- Một lần tham gia là một kèo đã qua, không bị huỷ, mà người đó được duyệt và không bị ghi vắng.
- Chủ kèo và người đã duyệt thấy liên hệ của nhau: số điện thoại, nếu không có thì email. Web báo trước điều này khi xin tham gia.
- Khi chặn nhau, hai bên không thấy kèo do nhau tạo và yêu cầu đang chờ bị huỷ. Chủ kèo chặn người đã duyệt thì người đó bị mời ra; người tham gia chặn chủ kèo thì tính như tự rút.
- Admin được gỡ một lần bom kèo khi xử lý báo cáo, ví dụ rút vì bị quấy rối.
- Không tự chặn mình và không chặn quản trị viên.
- Khoá tài khoản thì đăng xuất ngay, huỷ các kèo và yêu cầu chưa diễn ra, cập nhật lại số chỗ. Ẩn kèo chưa diễn ra thì kèo đó bị huỷ. Không tính bom trong các trường hợp này, lịch sử cũ giữ nguyên.
- Lưu thời gian theo UTC, hiển thị theo giờ Việt Nam.

## An toàn người dùng

- Số điện thoại, email và điểm hẹn cụ thể không hiện công khai.
- Nhắc người dùng hẹn ở nơi công cộng.
- Hồ sơ hiện số lần tham gia và số lần bom kèo.
- Cấm kèo vay mượn, đa cấp, bán hàng; web không thu phí hay đặt cọc.

## Công nghệ sử dụng

| Thành phần | Công nghệ |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Giao diện | Tailwind CSS v4, shadcn/ui (Base UI) |
| Database | Microsoft SQL Server 2022, Prisma ORM 7 (`@prisma/adapter-mssql`, Code-First) |
| Đăng nhập, phân quyền | Better Auth (MSSQL dialect) |

## Cơ sở dữ liệu dự kiến

| Bảng (`prisma/schema.prisma`) | Cột chính |
| --- | --- |
| `user` (`User`) | `id`, `email`, `name`, `role` (`STUDENT` \| `ADMIN`), `phoneNumber` (tuỳ chọn), `schoolId`, `studentCode`, `faculty`, `studyYear`, `isLocked`, `lockedAt`, `lockReason` |
| `session` (`Session`), `account` (`Account`), `verification` (`Verification`) | Các bảng lõi của Better Auth (OAuth tokens dùng `NVARCHAR(MAX)`) |
| `school_domains` (`SchoolDomain`) | `id`, `domain`, `schoolName`, `isActive` |
| `categories` (`Category`) | `id`, `name`, `slug`, `isActive` |
| `activities` (`Activity`) | `id`, `ownerId`, `categoryId`, `title`, `description`, `startTime`, `area`, `meetingPoint`, `slotsNeeded`, `approvedCount`, `status` (`OPEN`, `CANCELLED`), `isHidden`, `hiddenReason`, `createdAt`, `updatedAt`, `cancelledAt`, `cancelledById`, `version` |
| `join_requests` (`JoinRequest`) | `id`, `activityId`, `userId`, `status` (`PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`, `REMOVED`, `CANCELLED`), `requestedAt`, `reviewedAt`, `withdrawnAt`, `attendanceStatus`, `attendanceMarkedAt`, `attendanceMarkedById`, `penaltyWaived` |
| `reports` (`Report`) | `id`, `reporterId`, `targetUserId`, `activityId`, `category`, `description`, `status`, `isViolationConfirmed`, `reviewedById`, `reviewedAt`, `adminNote`, `createdAt` |
| `blocks` (`Block`) | `blockerId`, `blockedId`, `createdAt` |
| `notifications` (`Notification`) | `id`, `userId`, `message`, `link`, `isRead`, `createdAt` |

`User` tích hợp trực tiếp với bảng `user` của Better Auth. Cặp `(activityId, userId)` trong `JoinRequest` là duy nhất. Trạng thái Đủ người, Hoàn thành và hết hạn duyệt được suy ra từ số người và giờ hẹn. Số lần bom kèo được tính từ `JoinRequest`, `Activity` và báo cáo đã xác nhận.

## Bảo mật

- Kiểm tra quyền ở phía server, không chỉ ẩn nút; có trang lỗi 403 và 404.
- Điểm hẹn và thông tin liên hệ không được gửi xuống trình duyệt của người chưa được duyệt.
- Chống CSRF, kiểm tra dữ liệu đầu vào, khoá tạm khi đăng nhập sai nhiều lần.
- Mật khẩu và chuỗi kết nối không đưa lên Git.

## Kiểm thử

Test trên SQL Server thật, không dùng InMemory.

- Đăng ký bằng email ngoài danh sách; sinh viên mở trang quản trị.
- Sửa kèo của người khác; xem điểm hẹn khi chưa được duyệt.
- Hai lượt duyệt cùng lúc khi chỉ còn một chỗ; gửi yêu cầu trùng.
- Rút trước, đúng và sau mốc 2 tiếng; duyệt sát giờ.
- Điểm danh vắng, quá 48 giờ, admin sửa điểm danh.
- Chặn khi đang chờ và khi đã duyệt; khoá tài khoản đang có kèo.

## Cách làm với AI Agent

- Một Agent chính, đọc bản mô tả này trước khi code; chỉ thêm Agent phụ khi thật cần.
- Làm từng giai đoạn, tự chạy thử trên web rồi mới commit; không coi báo cáo PASS của Agent là bằng chứng.
- Đặt luật nghiệp vụ trong lớp Service phía server (`src/lib/services/`) của project Next.js App Router.

## Triển khai online

Demo trên máy cá nhân chạy SQL Server 2022 bằng Docker (`localhost:1433`). Khi triển khai lên Vercel, cần một SQL Server endpoint có thể truy cập từ Internet (ví dụ: Azure SQL gói miễn phí 100.000 vCore giây, 32 GB mỗi tháng, chọn tự tạm dừng khi hết hạn mức); container Docker `localhost` không thể được Vercel truy cập.

Nguồn, xem ngày 13/12/2026: [Azure SQL free offer](https://learn.microsoft.com/en-us/azure/azure-sql/database/free-offer).

## Phạm vi và hướng phát triển

Bản đầu gồm toàn bộ chức năng ở trên. Email mới được kiểm tra định dạng và tên miền, chưa chứng minh được người đăng ký sở hữu hộp thư, và chưa có quên mật khẩu.

Làm sau: xác thực email và quên mật khẩu, chat trong kèo, Google Maps, thông báo đẩy, đánh giá thành viên, gợi ý kèo bằng AI, khiếu nại, bảng lịch sử vi phạm và nhật ký quản trị.

## Kế hoạch triển khai

| Giai đoạn | Công việc | Xong khi |
| --- | --- | --- |
| 1 | Tạo project, model, migration, dữ liệu mẫu | Chạy được web, database có dữ liệu |
| 2 | Đăng ký, đăng nhập, hồ sơ, phân quyền | Sinh viên không vào được trang quản trị |
| 3 | Tạo, sửa, huỷ, tìm và lọc kèo | Lọc đúng theo danh mục, ngày, khu vực |
| 4 | Xin tham gia, duyệt, rút, mời ra, điểm danh, thông báo | Không duyệt được quá số người |
| 5 | Báo cáo, chặn, trang quản trị, dashboard | Admin ẩn được kèo vi phạm |
| 6 | Làm đẹp, kiểm thử, báo cáo và slide | Chạy trọn kịch bản demo |

## Kịch bản demo

1. Tài khoản A tạo kèo cầu lông cần 1 người, giờ hẹn cách hơn 3 tiếng.
2. Tài khoản B tìm thấy kèo và xin tham gia; lúc này chưa thấy điểm hẹn.
3. A duyệt; kèo chuyển sang Đủ người và B thấy điểm hẹn.
4. Tài khoản C mở kèo và không xin tham gia được.
5. B báo cáo một kèo vi phạm; admin ẩn kèo đó.

Điểm danh và bom kèo không làm được ngay với kèo mới tạo. Dữ liệu mẫu cần có sẵn một kèo đã qua giờ hẹn chưa quá 48 giờ; tạo lại dữ liệu này trước buổi bảo vệ.
