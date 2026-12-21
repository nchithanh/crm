# Routes

Slug **EN** (canonical). Path VI / legacy redirect → EN (dev: `next.config`; Pages: client `RouteRedirect`).

| Path | Ghi chú |
| --- | --- |
| `/login` | Pick: **MA** → user/pass → `POST /crm/login`; hoặc lĩnh vực demo → PIN Dexie |
| `/choose-vertical` | Redirect → `/login` (legacy) |
| `/` | Redirect → `/overview` |
| `/overview` | Tổng quan — chào + task gần nhất + KPI + ops strip + chart. **MA:** catalog (`classes`/`courses`/`rooms`/`teachers`) + finance API + tasks + holds; lead/attendance chi tiết vẫn demo-only (KPI 0). Home sau login MA |
| `/schedule` | Lịch = **Classes** (buổi). Kéo thả / điểm danh / đổi GV·phòng / hủy buổi. Bộ lọc drawer kiểu Google Calendar: checkbox màu multi-select theo GV / phòng (nhóm theo cơ sở) / khóa / trạng thái — không tick = tất cả. **MA:** `useMaCatalogData`; kéo thả → `apiUpdateClass`; ClassDrawer MA; không tạo buổi lẻ one-off |
| `/students` · `/students/[id]` | Học viên · KPI lọc được + bảng vận hành + panel phải (tab Tổng quan / Khóa / Điểm danh / Thanh toán / Bảo lưu / Ghi chú). Tổng quan sửa được thông tin cá nhân (owner, lễ tân). **MA:** `MaStudentsView` — honor `?q=` (seed ô tìm từ Command Palette); lọc trạng thái theo `computed_status` (Đang học · Hết gói · Chưa có gói · Bảo lưu · Học thử · Tạm nghỉ · Ngừng học); badge bảng/drawer theo `computed_status`; tên HV / **Xem** mở `MaStudentDrawer` (Hồ sơ + CTA Ghi danh / Xin bảo lưu / Sửa · Gói học + chip `#id` + Ghi danh gói mới · Học phí theo quyền · Bảo lưu theo quyền: Duyệt / Từ chối / Kết thúc sớm). Drawer mở theo `?open=<studentId>`. `/students/[id]` vẫn là trang demo (Dexie) |
| `/courses` · `/courses/[id]` · `/courses/view` | Khóa · list 1 CT; detail: hero **facts chung** (mã, lịch mẫu, **start/end khóa**, CN, phòng, GV…) → card **Kỳ hiện tại** (facts kỳ + lịch sử kỳ nhúng); CTA Sinh buổi / **Sinh kỳ kế tiếp**; warn «chưa kỳ sau» chỉ khi `term_count <= 1` |
| `/classes` · `/classes/[id]` | Buổi học · filter (khóa/GV/phòng/status/ngày) + session drawer (roster / điểm danh / đổi GV·phòng / hủy / conflict) |
| `/teachers` · `/teachers/[id]` | Giáo viên · courses + upcoming classes |
| `/rooms` | Phòng — tab **Lịch phòng** + **Danh sách** CRUD |
| `/subscriptions` | **MA:** danh mục SKU list đơn giản (tên · giá · trạng thái); bấm dòng mở drawer chi tiết (header loại/trạng thái, giá nổi, thẻ buổi/tháng/cọc/hạn kích hoạt, ghi chú); **Sửa** / **Thêm gói** form nhóm trường trong drawer; ngừng bán / mở bán lại từ detail (toast góc phải sau xác nhận); mặc định ẩn gói ngừng bán. Bán gói: chọn promotion / mã / point → quote API. List + hủy. Sửa SKU không đổi gói đã bán (snapshot). Demo: Dexie. Gate điểm danh theo remaining |
| `/mid-course-enroll` | Ghi danh giữa khóa — bước 1 chọn HV bằng ô tìm nhanh; đọc `?student=` từ drawer; preview **đủ buổi/giá SKU** + số buổi còn lại kỳ này; **MA** chọn promotion/mã/point + quote rồi `POST …/subscriptions/mid-course` |
| `/promotion` | **MA:** card cấu hình point (ân hạn vàng / tỷ lệ tích sky / đổi xanh), tab Hiện vật, tạo chương trình + quà buổi. Chip loại ưu đãi + badge Đang chạy / Tắt. Demo: Dexie như trước |
| `/follow-up` | **MA:** pipeline lead API; cột màu theo giai đoạn (Mới sky · Liên hệ xám · Học thử vàng · Chốt xanh · Mất hồng); convert chỉ khi `won`. Demo: Dexie |
| `/campaigns` · `/campaigns/[id]` | Link CTA. **MA:** API + tab CTV (NV CRM và cộng tác viên). Chip kênh; badge NV / CTV; Đang chạy / Tạm dừng. Copy `/r/?slug=`. Detail demo Dexie |
| `/r/[slug]` · `/r/?slug=` | Landing công khai (không login). MA: thử `GET /crm/public/{org}/cta/{slug}` rồi Dexie. Pages 404 `/r/{slug}` → query |
| `/parking` | **MA:** trừ buổi giữ xe; ô KPI số buổi còn (xanh / vàng ≤1 / hồng = 0); sửa quà nếu Boss/matrix `gifts.edit`. Không chặn điểm danh. Demo: chưa mở |
| `/finance` | Tài chính — tổng quan |
| `/collect-fees` | Thu học phí (POS). Mobile tab giữa = Học phí. **MA:** sau khi thu hiện nút **Xuất phiếu** → `/receipt?id=` |
| `/payment-accounts` | Tài khoản SePay nhận tiền theo khoảng subscription. Owner sửa; lễ tân xem |
| `/receivables` | Công nợ HV |
| `/revenue` | Doanh thu |
| `/collections` | Lịch sử thu. Mỗi dòng có icon xuất **Phiếu xác nhận học phí** → `/receipt?id=` |
| `/receipt` | Phiếu xác nhận học phí A4 (tiếng Việt, print-ready). Demo: số phiếu `{MÃ}{yy}.{mm}.{seq}` từ Dexie. **MA:** `GET /payments/{id}` + installment / subscription / HV / khóa / chi nhánh; số phiếu `PT-YYMM-XXXX`. Mở từ `/collections` hoặc sau thu `/collect-fees`. Quyền MA: nav `ledger` hoặc `collect` |
| `/holds` | Bảo lưu (Ops). `?open=<holdId>` mở chi tiết phiếu (MA + demo); học viên/phiếu là chip `#id` link. |
| `/attendance` · `/qr-attendance` | Lễ tân điểm hộ: **MA** có **date picker** (mặc định hôm nay) để chọn buổi ngày khác — UAT-BUG-02. Mark/clear qua API attendance. QR + geofence = demo |
| `/tasks` | Tác vụ — demo Dexie; **MA** → API (`ma-tasks-api.md`). Drawer tab hoạt động: Tất cả / Comment / Lịch sử. Ảnh mô tả/comment: thumbnail bấm mở lightbox |
| `/staff` | **MA boss only** — quản lý TK (tạo/sửa/đổi MK/khóa/chi nhánh/share) (`ma-staff.md`) |
| `/room-bookings` · `/dolphin-ai` | Đặt phòng · Dolphin AI |
| `/shoot-schedule` | Quản lý lịch quay (Vận hành). Demo: Dexie `shootSchedules` (seed một lần từ `LỊCH QUAY.xlsx` qua `lib/shoot-schedule-data.ts` + `lib/shoot-schedule-store.ts`, meta `shootSchedule:seed:v1`). Tab **Lịch quay lớp** (tháng 09–12, KPI, lọc cơ sở/trạng thái/tìm, bảng) · **Dạng lịch** (lưới tháng T2–CN năm 2026; chưa xếp ngày nằm trên lưới). Drawer: xem chi tiết, đổi nhanh trạng thái (đã quay / hủy / chưa xếp), sửa, xóa (bấm 2 lần). Thêm mới bằng nút **Thêm buổi quay**. Trạng thái `planned` = đã xếp ngày, chưa quay. MA: form có chọn **Khóa CRM** (`course_id`, điền tên lớp/GV từ khóa; nhắc hẹn TODO). Quyền đọc/sửa: menu `shootSchedule` trong ma trận `/settings/access` (boss luôn; mặc định Quản lý/Marketing) — demo và MA. MA: đọc/ghi qua API `/shoot-schedules` (`lib/shoot-schedule-ops.ts`); demo vẫn Dexie. Nav key `shootSchedule`; mặc định Boss/Quản lý/Marketing |
| `/guide` | Hướng dẫn sử dụng — Course / Class / SKU / Subscription / flow. Menu Hệ thống |
| `/settings/access` | Ma trận phân quyền: **Tác vụ** · Khóa học · **Sửa quà sau khi nhận** (`gifts.edit`, mặc định owner) · Menu · Tab. Chỉ **Boss** sửa. **MA**: Boss thêm/xóa role optional. `/staff` gán được role custom |
| `/menu` | Menu mobile SSI: user · chi nhánh · tab Quản lý/Hỗ trợ · lưới icon theo nhóm. **MA** cùng layout demo (chi nhánh từ `/branches`; boss + Tài khoản); Hỗ trợ = Zalo + logout |
| *(shell header desktop)* | Trái: ô **search** → Command Palette (Ctrl+K) — **MA + demo**. Palette MA: dữ liệu API (HV/khóa/lớp/GV/phòng/task + nợ nếu có quyền tiền); hit HV → `/students?q=`, khóa → `/courses/view/?code=`. Phải: VI/EN · chuông (MA: badge từ `GET /notifications/unread-count`, popover `GET /notifications`; demo: tĩnh) · CTA theo role (**Thu học phí** · **Điểm danh** · **Ghi danh giữa khóa** · **Báo cáo**) · avatar (xl+) · logout. FAB palette cũng bật trên MA |

Redirect legacy → canonical: `/` → `/overview`; `/enroll` → `/mid-course-enroll`; `/leads` → `/follow-up`; `/finance/collect` `/fees` `/thu-hoc-phi` → `/collect-fees`; `/finance/debts` `/cong-no` → `/receivables`; `/finance/revenue` `/doanh-thu` → `/revenue`; `/finance/ledger` → `/collections`; `/ai` → `/dolphin-ai`; `/diem-danh-qr` → `/qr-attendance`; `/dat-phong` → `/room-bookings`; VI khác → EN như trước.

**Thông báo thành công / thất bại:** toast góc phải trên `SuccessPopup` (mount trong `AuthGate`) qua `notifySuccess()` và lỗi API `crmFetch`/`crmUpload`. Validate field vẫn inline. Confirm giữ lỗi trong popup và thêm toast.

**Xác nhận thao tác quan trọng:** dùng `ConfirmDialog` (không `window.confirm`). Hủy gói (Subscription MA), hủy buổi (class drawer), khóa nhân viên (`/staff`), xóa role (`/settings/access`).
