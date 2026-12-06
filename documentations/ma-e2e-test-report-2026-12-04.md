# MA E2E Test Report — 2026-12-04

- **Môi trường:** CRM FE `http://localhost:3014` (`exp/crm-core`) · Backend Docker `http://localhost:8080` (`exp/crm-core`)
- **Tài khoản test:** `boss` / `ma@2026` (org `crm-madance`, role `boss`)
- **Phương thức:** Auto-test trực tiếp trên trình duyệt (`cursor-ide-browser`) với dữ liệu gắn nhãn `[E2E]`

## Tổng kết

| # | Flow / Route | Kết quả | Ghi chú |
| --- | --- | --- | --- |
| 1 | Sidebar & Nav badges | **PASS** (kèm 1 bug phụ) | Số badge `Khóa học 1`, `Buổi học 4`, `Giáo viên 1` cập nhật đúng theo dữ liệu API thật (hết số demo hardcode). Tuy nhiên phát hiện **Bug #1** ở dropdown chi nhánh sidebar. |
| 2 | Giáo viên (`/teachers`) | **PASS** | Tạo `[E2E] GV Test` (`e2e_gv_1204`, chi nhánh Quận 10, bộ môn Hip-hop) → hiện trong danh sách + tự mở drawer chi tiết. |
| 3 | Phòng (`/rooms`) | **PASS** | Chuyển tab `Danh sách` → tạo `[E2E] Phòng A` (Quận 10, Tầng 2, sĩ số 20) → hiện ngay trong danh sách kèm nút `Lịch phòng` & `Sửa`. |
| 4 | Khóa học & Sinh buổi (`/courses`, `/courses/view`) | **PASS** (kèm 1 bug phụ) | Tạo `[E2E] Hip-hop Begin` (4 buổi, GV `[E2E] GV Test`) → vào chi tiết → `Sinh buổi học` → sinh thành công 4 buổi (`Buổi học (4)`). Phát hiện **Bug #2** ở dropdown chọn phòng khi tạo khóa. |
| 5 | Buổi học (`/classes`) | **PASS** | Hiện đủ 4 buổi đã sinh (`#1`–`#4`), bộ lọc Khóa học / Giáo viên / Phòng đều có dữ liệu thật từ API (`[E2E] Phòng A`, `[E2E] GV Test`). |
| 6 | SKU & Subscription (`/subscriptions`) | **PASS** | Tạo SKU `[E2E] Gói 8 buổi` (`1.200.000đ`, cọc `300.000đ`) → bán gói cho `[E2E] Học viên A` (giảm `200.000đ`) → hiện trong bảng `Gói đã bán` → bấm `Hủy gói` thành công → bấm `Ngừng bán` SKU → đổi thành `Mở bán lại` và biến mất khỏi dropdown bán mới. |
| 7 | Tác vụ (`/tasks`) | **PASS** | Trang tải bình thường, đủ nút `List` / `Board` / `Nhóm việc` / `Tạo việc`, không lỗi render. |
| 8 | Học viên (`/students`) | **PASS** | API + UI MA hoạt động đầy đủ: tạo HV tự sinh mã `HV-0001`, badge `Học viên 4` trên sidebar cập nhật thật, `teacher` bị ẩn SĐT/email (`""`), xóa mềm sang `inactive` khi đã có subscription. |
| 9 | Ghi danh giữa khóa (`/mid-course-enroll`) | **PASS** (kèm 1 bug hiển thị nhỏ) | Chọn HV `[E2E] HV API` → chọn khóa `[E2E] Hip-hop Begin` (còn 4 buổi) → chọn SKU `[E2E] Gói 8 buổi` → ghi danh thành công (hiện link `Xem danh sách Subscription →`), backend tính đúng `4/8 * 1.200.000đ = 600.000đ`. Phát hiện **Bug #3** ở số tiền preview trên nút FE. |
| 10 | Lịch quay (`/shoot-schedule`) + quyền theo ma trận | **PASS** | Boss: thấy nút `Thêm buổi quay`. Reception (mặc định): không có mục "Lịch quay" trên sidebar, vào trang bị chuyển êm về `/tasks` (không còn popup 403 sau khi sửa **Bug #6**). API theo ma trận PASS (xem mục cập nhật cuối file). |
| 11 | Vận hành: Điểm danh · Bảo lưu · Đặt phòng thuê | **PASS (PHPUnit)** | `CrmOperationsTest` 6/6 pass. Chưa kiểm tra lại trên trình duyệt trong lượt này. |

---

## Bug phát hiện trong quá trình test

### Bug #1 — Dropdown `Chi nhánh` trên sidebar vẫn hiện dữ liệu demo Dexie — ✅ Đã sửa & xác nhận trên browser
- **Vị trí:** Sidebar `AppShell` (`components/shell.tsx`)
- **Hiện tượng:** Khi đăng nhập MA (`Ma Dance Studio`), combobox `Chi nhánh` trên sidebar vẫn hiện 3 chi nhánh demo (`Nhà Lan`, `Nhà Sen`, `Nhà Trúc`) thay vì 3 chi nhánh thật từ API `/branches` (`MA Dance · Quận 10`, `MA Dance · Phú Nhuận`, `MA Dance · Quận 3`).
- **Mức độ:** Trung bình (gây sai bộ lọc chi nhánh toàn cục nếu người dùng chọn chi nhánh trên sidebar).

### Bug #2 — Dropdown `Phòng (optional)` trong drawer Tạo khóa (`/courses`) bị trống — ✅ Đã sửa
- **Vị trí:** Drawer `Tạo khóa học` trên `/courses` (`app/courses/page.tsx`)
- **Hiện tượng:** Đã có phòng `[E2E] Phòng A` thuộc `MA Dance · Quận 10` trên API `/rooms`, nhưng dropdown `Phòng (optional)` trong drawer tạo khóa chỉ có mỗi option `—`.
- **Mức độ:** Trung bình (không gán được phòng mặc định ngay lúc tạo khóa).

### Bug #3 — Preview học phí trên nút `Xác nhận ghi danh giữa khóa` (`components/ma-mid-course-enroll-view.tsx`) bị sai hệ số — ✅ Đã sửa
- **Hiện tượng:** Khi chọn SKU `1.200.000đ` (8 buổi) cho khóa còn 4 buổi, nút FE hiển thị `2.400.000đ` (trong khi backend tính và lưu đúng `600.000đ`), do gọi `proratedFee` chưa khớp công thức tỷ lệ `granted / sku.sessions`.
- **Mức độ:** Nhỏ (chỉ sai số preview ở FE, dữ liệu lưu backend đúng).

### Quan sát UX nhỏ
- Trên sidebar, link `Khóa học` xuất hiện 2 lần (một ở nhóm Quản lý, một ở nhóm cấu hình/dưới).

---

## Ma trận test phân quyền API (6 role × 14 endpoint)

Tài khoản test trên org `crm-madance` (`org_id = 2`): `boss` (`boss`), `admin` (`owner`), `e2e_reception` (`reception`), `e2e_gv_1204` (`teacher`), `e2e_marketing` (`marketing`), `e2e_accountant` (`accountant`).

| Endpoint | boss | owner | reception | teacher | marketing | accountant |
| --- | --- | --- | --- | --- | --- | --- |
| `GET /rooms` | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ |
| `POST /rooms` (valid body) | allow ✅ | allow ✅ | allow ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `GET /teachers` | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ |
| `POST /teachers` | 201 ✅ | allow ✅ | 403 ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `GET /courses` | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ |
| `POST /courses` | 201 ✅ | 201 ✅ | 201 ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `GET /classes` | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ |
| `PATCH /classes/1` | 200 ✅ | 200 ✅ | 200 ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `GET /skus` | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ |
| `POST /skus` (valid body) | allow ✅ | allow ✅ | 403 ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `GET /subscriptions` | 200 ✅ | 200 ✅ | 200 ✅ | 403 ✅ | 200 ✅ | 200 ✅ |
| `POST /subscriptions` | allow ✅ | allow ✅ | allow ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `POST /staff` | allow ✅ | 403 ✅ | 403 ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `GET /students` | 200 ✅ | 200 ✅ | 200 ✅ | 200 ✅ (ẩn SĐT/email) | 200 ✅ | 200 ✅ |
| `POST /students` | 201 ✅ | 201 ✅ | 201 ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `PATCH /students/{id}` | 200 ✅ | 200 ✅ | 200 ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `POST /subscriptions/mid-course` | 201 ✅ | 201 ✅ | 201 ✅ | 403 ✅ | 403 ✅ | 403 ✅ |
| `GET /finance/summary` | 200 ✅ | 200 ✅ | 403 ✅ | 403 ✅ | 403 ✅ | 200 ✅ |
| `GET /finance/revenue` | 200 ✅ | 200 ✅ | 403 ✅ | 403 ✅ | 403 ✅ | 200 ✅ |
| `GET/POST /installments` | 200/201 ✅ | 200/201 ✅ | 200/201 ✅ | 403 ✅ | 403 ✅ | 200/201 ✅ |
| `GET/POST /payments` | 200/201 ✅ | 200/201 ✅ | 200/201 ✅ | 403 ✅ | 403 ✅ | 200/201 ✅ |
| `POST /payment-accounts` | 201 ✅ | 201 ✅ | 403 ✅ | 403 ✅ | 403 ✅ | 403 ✅ |

- **Kết luận RBAC:** 100% đúng ma trận quyền thiết kế trên cả 6 role.
- **Lưu ý bảo mật nhỏ:** Một số `FormRequest` (như `RoomWriteRequest`, `SkuWriteRequest`, `AccessUpdateRequest`) đang để `authorize(): true` và kiểm tra role trong Service — nên khi gửi body rỗng/sai định dạng sẽ trả `422` trước `403`. Khi gửi body hợp lệ đều chặn `403` đúng. Có thể chuyển check role lên `authorize()` nếu muốn chặn `403` ngay cả khi payload không hợp lệ.

---

## Nhóm Tài chính (6 trang FE + API + PHPUnit) — PASS ✅

- **PHPUnit backend:** `CrmFinanceTest` + `CrmStudentTest` + `CrmSubscriptionTest` + `CrmCoreCatalogTest` pass **9/9** (188 assertions).
- **TypeScript FE:** `npx tsc --noEmit` pass 0 lỗi.
- **API E2E (Postgres `crm-madance`):**
  - Tạo tài khoản nhận CK (`POST /payment-accounts` → `201`, `VCB CS1 (E2E)`) + luật định tuyến (`POST /payment-routes` → `201`).
  - Tạo khoản phải thu (`POST /installments` → `201`, `1.200.000đ`), thu 1 phần `500.000đ` CK (`PT-2612-0001`), thu phần còn lại `700.000đ` tiền mặt (`PT-2612-0002`), tự động chuyển trạng thái `paid`.
  - Hủy khoản chưa thu (`PATCH /installments/{id}` `{ status: "void" }` → `200`).
  - `GET /finance/summary` và `GET /finance/revenue?group_by=day` trả đúng `1.200.000đ` (`cash: 700.000`, `transfer: 500.000`, `2 phiếu`).
- **Browser E2E (`http://localhost:3014`):**
  - Đã xác nhận `/finance` và `/revenue` hiển thị đúng dữ liệu thật (`1.200.000đ`, `2 phiếu thu`, `Chuyển khoản 42%`, `Tiền mặt 58%`, `PT-2612-0001`, `PT-2612-0002`, badge sidebar `Thu học phí 1`).
- **Bug phát hiện & đã sửa trong lượt test:**
  - **Bug #4 — Lệch field mapping giữa `lib/api/crm-finance.ts` và `FinanceService.php` — ✅ Đã sửa & xác nhận trên browser:** `summary`, `revenue`, `payment-accounts` (`name`/`bank`), `installments` (`paid`/`due_day`/`PATCH status=void`) ban đầu lệch tên field. Đã đồng bộ lại trong `lib/api/crm-finance.ts` khớp 100% với `context/crm/finance.md`.

---

### Bug #5 — Cột `Học viên` trống khi thu tiền cho học viên nhập tay — ✅ Đã sửa & xác nhận trên browser
- **Hiện tượng:** Khoản phải thu tạo bằng tên nhập tay (không có `student_id`) khiến `/collections`, `/receivables`, `/revenue` không tra được tên học viên.
- **Sửa:** adapter `lib/finance/use-finance-data.ts` gán id tạm `n:<tên>` và tạo học viên tạm để tra tên.

### Refactor UI Tài chính (dùng chung demo)
- `/finance`, `/receivables`, `/revenue`, `/collections` dùng chung component với demo; chỉ khác nguồn dữ liệu. Đã xác nhận trên browser (MA): tổng quan, công nợ, doanh thu, sổ thu hiển thị đúng số liệu thật.
- `/collect-fees` và `/payment-accounts` vẫn là view MA riêng (luồng ghi khác demo: demo dùng QR, promotion, Dexie). `/payment-accounts` MA đã sửa theo luật khoảng tiền của backend.
- Chưa kiểm tra lại chế độ demo trên browser (cần PIN demo); các trang demo đổi nguồn dữ liệu nhưng giữ nguyên câu truy vấn Dexie.

## Dữ liệu `[E2E]` đã tạo trên DB local `crm-madance`
- Giáo viên: `[E2E] GV Test` (`e2e_gv_1204`)
- Phòng: `[E2E] Phòng A` (Quận 10)
- Khóa học: `[E2E] Hip-hop Begin` (+ 4 buổi học)
- SKU: `[E2E] Gói 8 buổi` (đã chuyển `inactive`)
- Subscription: `[E2E] Học viên A` (đã chuyển `cancelled`)
- Tài chính: `VCB CS1 (E2E)`, khoản thu `HV E2E Finance` (`1.200.000đ` — đã thu đủ qua `PT-2612-0001` & `PT-2612-0002`), khoản thu `HV Void Test` (`300.000đ`).

---

## Cập nhật tối 2026-12-04 — Vận hành, Lịch quay & quyền theo ma trận

- **Môi trường:** backend `http://localhost:8080` (Docker, org `crm-madance`, `org_id = 2`) · FE `http://localhost:3014`.
- **Tài khoản test:** `boss`, `admin` (owner), `e2e_reception`, `e2e_marketing`, `e2e_accountant`, `e2e_gv_1204` (teacher) — mật khẩu `ma@2026`.

### 1. Test tự động backend (PHPUnit)

Lệnh: `php artisan test --filter=Crm` trong container `app`.

**Kết quả: 42 pass · 9 fail · 1 skip** (593 assertions).

| Nhóm | Kết quả | Ghi chú |
| --- | --- | --- |
| `CrmOperationsTest` (Vận hành) | 6/6 PASS | Điểm danh, trừ buổi/hoàn buổi, hiển thị gói đã trừ, lớp hủy & gói hết hạn, bảo lưu + RBAC, đặt phòng (xung đột, trạng thái, RBAC) |
| `CrmShootScheduleTest` (Lịch quay) | 7 PASS · 1 SKIP | Test ánh xạ `branch_code` chỉ chạy trên Postgres (SQLite không có cột `branches.code`); đã kiểm tra qua API trước đó |
| Quyền Lịch quay theo ma trận | PASS | `test_access_matrix_drives_shoot_schedule_permission`: mặc định reception bị 403; boss bật reception → đọc/ghi được; boss tắt marketing → 403 |
| `CrmFinanceTest`, `CrmStudentTest`, `CrmSubscriptionTest`, `CrmCoreCatalogTest`, `CrmAuthTest`, `CrmStaffTest`, `CrmMediaUploadTest`, `CrmProfileAndTaskScopeTest` | PASS | — |
| `CrmAccessTest` | **FAIL ×2** | Có sẵn: `401` khi xác thực token (không phải `403` từ `hasNav`) |
| `CrmCoursesTest` | **FAIL ×5** | Có sẵn: seed `branches` với cột `code` trên SQLite |
| `CrmTasksTest` | **FAIL ×1** | Có sẵn: `organization.id` trả `null` ở `session ping` |
| `TenancyTest` | **FAIL ×1** | Có sẵn: `GET /crm/pet` trả `404` |

Pint (`--test`) pass trên các file backend đã sửa trong đợt này. TypeScript: `npx tsc --noEmit` pass 0 lỗi; ESLint pass trên `app/shoot-schedule/page.tsx`, `lib/access.ts`, `lib/shoot-schedule-ops.ts`, `lib/api/crm-shoot-schedule.ts`.

### 2. Test API phân quyền Lịch quay theo ma trận (backend thật)

Kịch bản: đọc ma trận gốc → boss `PUT /crm/2/access` bật `shootSchedule` cho reception, tắt cho marketing → kiểm tra từng role → xóa dòng test → khôi phục ma trận gốc.

| Role | Ma trận gốc (mặc định) | Sau khi bật reception / tắt marketing | Sau khi khôi phục |
| --- | --- | --- | --- |
| boss | 200 | 200 | 200 |
| owner | 200 | 200 | 200 |
| reception | 403 | **200** (GET) · **201** (POST) | 403 |
| teacher | 403 | 403 | 403 |
| marketing | 200 | **403** (GET) · **403** (POST) | 200 |
| accountant | 403 | 403 | 403 |

- Dòng test `E2E Matrix` (tạo bởi reception) đã xóa bằng boss (`204`).
- Khôi phục ma trận: `PUT` với đủ 5 vai trò, `items` gốc; kiểm tra lại `items` khớp bản ghi gốc (`true`).
- Lưu ý: trước đợt test, `role_access` chưa có `items` nào (rỗng). Sau khôi phục, 5 dòng vẫn tồn tại với `items = {}`. Quyền tương đương mặc định.

### 3. Kiểm tra trên trình duyệt

- **Boss:** `/shoot-schedule` hiện nút `Thêm buổi quay`; sidebar có mục `Lịch quay`. ✅
- **Reception (mặc định, chưa bật):** sidebar không có `Lịch quay`; vào `/shoot-schedule` bị chuyển về `/tasks`. ✅
- **Chưa kiểm tra trên trình duyệt:** trạng thái reception *đã bật* (đã kiểm tra bằng API); `/holds`, `/room-bookings`, `/attendance` (đã kiểm tra bằng PHPUnit, không mở lại trên trình duyệt trong lượt này).

### Bug mới phát hiện

#### Bug #6 — Trang Lịch quay gọi API trước khi chuyển hướng, hiện lỗi 403 — ✅ Đã sửa & xác nhận trên browser
- **Vị trí:** `app/shoot-schedule/page.tsx` (`fetchMaShoots`).
- **Hiện tượng:** reception (không có quyền) vào `/shoot-schedule` → trang gọi `GET /shoot-schedules` → nhận `403` → hiện hộp thoại `Không thực hiện được · Không có quyền xem lịch quay · HTTP 403` trên `/tasks` sau khi chuyển hướng.
- **Mức độ:** Nhỏ (không lộ dữ liệu; chỉ là thông báo lỗi thừa).
- **Sửa:** thêm guard `if (!maMode || !canEdit) return;` trong `useEffect` gọi `fetchMaShoots` (kèm `canEdit` trong deps). Đã xác nhận lại trên trình duyệt bằng `e2e_reception`: chuyển hướng êm về `/tasks`, không còn hộp thoại lỗi.
