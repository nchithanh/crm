# Changelog

## 2026-12-21

- **MA · Màu nhận biết:** `/follow-up` cột + badge giai đoạn; `/promotion` KPI point + chip loại ưu đãi; `/campaigns` chip kênh + NV/CTV + trạng thái; `/parking` KPI buổi còn (xanh / vàng / hồng). Semantic tách brand. Demo Dexie không đổi.
- **MA · Phiếu thu A4:** `/receipt?id=` đọc API (`GET /payments/{id}` + installment / gói / HV / khóa / chi nhánh), số phiếu `PT-YYMM-XXXX`. Icon xuất trên `/collections`; nút xuất sau thu trên `/collect-fees`. Quyền mở phiếu: `ledger` hoặc `collect`. Demo Dexie không đổi. QR điểm danh vẫn demo-only.
- **MA · Promotion / Lead / CTA / giữ xe:** `/campaigns` + CTV, landing public `/r/?slug=`, `/follow-up` pipeline + convert khi `won`, `/promotion` point + hiện vật + quà buổi, bán gói/mid-course quote, `/parking` trừ buổi, Boss cấp `gifts.edit`. Demo Dexie không đổi.
- **Toast góc phải trên:** thành công (`notifySuccess`, ~3s) và lỗi API / thao tác (4xx · 5xx + Zalo · mạng, ~5s) cùng `SuccessPopup` dưới header, `z-[90]`. Confirm vẫn giữ lỗi trong popup. Validate field vẫn inline. `/settings/access` dùng cùng host.
- **SKU Ngừng bán / Mở bán lại:** sau xác nhận thành công hiện toast góc phải (`Ngừng bán: {tên}` / `Mở bán lại: {tên}`).
- **MA · SKU drawer `/subscriptions`:** chi tiết gói — header mã + loại + trạng thái, giá nổi, thẻ buổi / tháng / cọc / hạn kích hoạt, ghi chú riêng; form tạo/sửa nhóm Thông tin gói · Giá bán · Hạn. List vẫn tên · giá · trạng thái.
- **Confirm trên drawer:** `CrmModalShell` `z-[70]` để popup xác nhận (Ngừng bán / Mở bán lại…) không bị drawer che; Esc chỉ đóng lớp trên cùng.

## 2026-12-20

- **MA · SKU trên `/subscriptions`:** catalog dạng bảng; **Thêm gói** / **Sửa** (`PATCH /skus/{id}`); mặc định chỉ gói đang bán, toggle hiện gói ngừng bán. Không tách route. Sửa SKU không đổi gói đã bán.
- **MA · SKU list + drawer:** list chỉ tên · giá · trạng thái; bấm dòng mở drawer chi tiết; Sửa / Thêm gói / ngừng bán trong drawer.

## 2026-12-14

- **Khóa · Kỳ hiện tại gọn:** ẩn buổi đã sinh / số buổi KH / kỳ trước·sau; Sắp·Đang·Đã·Hủy ghép 1 dòng badge.
- **Khóa · hero start/end:** facts chung có **Ngày bắt đầu khóa** (`program_start_day` = kỳ 1) + **Ngày kết thúc khóa**.
- **Khóa · detail tách facts:** hero chỉ thông tin chung khóa; card «Kỳ hiện tại» gồm facts kỳ + **Lịch sử kỳ** nhúng (một card).
- **Khóa · warn kỳ sau:** badge/banner «Chưa có kỳ kế tiếp» chỉ khi CT mới có 1 kỳ (`term_count <= 1`). Đã có ≥2 kỳ mà đang ở kỳ cuối → nhãn «Đang ở kỳ cuối»; CTA «Sinh kỳ kế tiếp» vẫn hiện. Payload thêm `term_count`.
- **Khóa · lịch sử kỳ:** badge **Đã qua / Đang học / Sắp tới** theo ngày; highlight kỳ đang học; mặc định mở kỳ đang học.
- **Khóa · ngày kết thúc:** bỏ nhãn «Biên chương trình»; create/update có «Ngày kết thúc khóa» (`program_end_day`); generate / open-next chặn buổi/kỳ ngoài hạn. Không còn auto end = buổi preview cuối.
- **Ship model B + pending:** BE DDL `course_terms` / `term_id` / `activation_window_days` / pending fields + backfill A→B; generate/open-next trên cùng CT; carry đổi `term_id`; `POST …/subscriptions/{id}/activate`. FE list/detail 1 CT; series = kỳ; activate UI; SKU `activation_window_days`. Docs BE `courses.md` / `subscriptions.md` đánh dấu ship.
- **FE hướng B (contract):** `crm-courses` map `current_term_id` / `next_term_id`; open-next refresh cùng course; subscriptions `pending` + activate.
- **SoT hướng B (docs):** đã chuyển sang ship (không còn “mục tiêu”).

## 2026-12-13

- **Khóa · list phân biệt kỳ:** dưới tên hiện `Kỳ N · start → end` (mỗi dòng = 1 kỳ; bỏ code trên list).
- **Ghi danh giữa khóa · đủ SKU:** không còn prorate theo buổi còn lại kỳ này. Cấp đủ buổi/giá SKU; kỳ này thiếu buổi → học tiếp kỳ sau (carry). BE `enrollMidCourse` + installment; FE preview/confirm; docs subscriptions/flows/pages.
- **Sinh buổi · confirm giờ:** dialog xác nhận dùng giờ buổi đã chọn (đồng nhất / có giờ riêng), không còn luôn hiện giờ mẫu.
- **Buổi học · tên GV:** catalog MA gộp staff + teachers (`people`) để list buổi / lịch / drawer hiện tên khi boss/staff dạy (trước đó `—`).
- **Khóa · list cảnh báo:** item chưa sinh buổi / chưa có kỳ sau — viền vàng + 1 tag lý do (thay cụm badge status).
- **Khóa · detail đủ facts:** hero lưới thêm mã, style, level, thứ học, giờ mẫu, số buổi kế hoạch / đã sinh, thời lượng tháng, trợ giảng, link kỳ trước/sau; **status stage buổi** (sắp/đang/đã/hủy) + trạng thái khóa / sinh buổi.
- **Khóa · sinh kỳ = sinh lớp:** bỏ stub kỳ trống sau generate. `POST /courses/{id}/open-next-term` tạo kỳ sau + sinh buổi một bước. FE luôn cảnh báo khi chưa có kỳ kế tiếp + CTA «Sinh kỳ kế tiếp» (drawer).
- **Khóa · lịch sử kỳ:** BE `GET /courses/{id}/series` (các kỳ cùng series + đếm buổi theo status). FE block «Lịch sử kỳ» dưới hero: timeline, accordion buổi, link mở kỳ khác.
- **Khóa · detail bố cục gọn:** 1 hero card (tên + status + 1 primary CTA) + lưới label–value (kỳ, lịch, biên CT, CN, phòng, sĩ số, GV, mã); alert kỳ sau 1 dòng. Overview chỉ mô tả — không dump KPI/bảng; tab Classes/Teachers độc lập.
- **Khóa · chuỗi kỳ (series):** 1 course = 1 kỳ; sau `generate-classes` BE tự tạo stub kỳ sau + carry gói còn buổi. FE map `series_*` / `next_term_needs_generate` / `next_course_code`; list + detail badge nhắc sinh buổi; banner «Mở kỳ sau»; popup sau sinh nếu có kỳ sau / carry. Docs: `ma-courses-api.md`, BE `context/crm/courses.md`.

## 2026-12-12

- **Khóa học · sửa khóa:** chi tiết khóa nút «Sửa khóa» mở `CourseCreateDrawer` (mode edit). Đổi tên / sĩ số / GV / phòng / giờ / mô tả / trạng thái; sau khi đã sinh buổi thì khóa chi nhánh · ngày bắt đầu · thứ · số buổi. MA `PATCH /courses/{id}`; demo `updateCourse`. Không cho sĩ số < số HV hiện tại.
- **Khóa học · đổi GV → buổi chưa diễn ra:** BE `CourseService::update` đẩy `teacher_id` (và room/giờ/tên nếu đổi) xuống `classes` còn lại. FE confirm nêu số buổi sẽ đổi theo.

- **Giáo viên · nhiều chi nhánh:** 1 GV gắn nhiều CN cụ thể. BE: bảng `organization_user_branches`, API `branch_ids[]` + `branch_id` primary (`0`/rỗng = mọi CN); filter `?branch_id=` khớp primary hoặc junction. FE `/teachers`: chip multi-select + chi nhánh chính; list/drawer hiện nhiều badge; demo Dexie `branchIds`. Docs: `backend/context/crm/teachers.md`.
- **Fix multi-role/branch sync trên MA:** `Schema::hasTable` sai khi CRM `search_path=merchant,public` → junction không ghi. Đổi `CrmPublicTable::exists` (`to_regclass('public…')`).

- **Staff · multi-role (nhiều chức vụ / 1 tài khoản):** Boss gắn nhiều role cho cùng user (vd. `teacher` + `reception`). BE: bảng `organization_user_roles`, `roles[]` + `primary_role` trên create/update; login/`/me`/list staff trả `role` (primary) + `roles[]`; quyền runtime = **union** (`CrmRequestRoles`). FE: form `/staff` chọn nhiều chip + chức vụ chính; badge nhiều role; nav / quyền cứng / path dùng union `roles`. Boss không gắn kèm role khác. Docs: `backend/context/crm/staff.md`, `access.md`, `auth.md`, `profile.md`.

## 2026-12-11

- **Tác vụ · danh sách người phụ trách:** bỏ lọc cứng 6 role hệ thống (`app/tasks/page.tsx`). MA dùng toàn bộ nhân sự active từ `GET /staff` (kể cả role tùy chỉnh); demo dùng toàn bộ `users` Dexie. Trước đó user thuộc role custom (vd. role tạo mới trong Phân quyền) không hiện khi giao / kiểm tra việc, lọc chip và tên trong hoạt động. Demo cũng hiện thêm Boss / Marketing (trước bị loại).

## 2026-12-10

- **Popup xác nhận cho mọi CTA ghi dữ liệu:** hook `useConfirmAction()` (`components/confirm-action.tsx`) bọc `ConfirmDialog`. Áp dụng cho cả MA (API) và demo (Dexie): follow-up (Zalo hàng loạt, phân công, kéo thả stage, thêm lead, đổi stage / chuyển đổi / nhắc việc / ghi tương tác, tạo mã khuyến mãi); học viên (tạo việc follow-up hàng loạt, ghi chú, sửa hồ sơ, chuyển lớp, gắn cờ, xin bảo lưu, duyệt / từ chối bảo lưu, tạo / ghi danh); bán gói + tạo gói học; ghi danh giữa khóa; thu tiền + áp khuyến mãi khoản thu; tạo khóa học; điểm danh (trang điểm danh, QR, chi tiết lớp, điểm danh giáo viên, «Điểm danh tất cả», «Hoàn tác»); bảo lưu (duyệt / từ chối / kết thúc sớm); lịch quay (lưu, đổi trạng thái, xóa); phân quyền (đổi ô ma trận, đổi phạm vi xem việc, tạo role, khôi phục mặc định); tài khoản thanh toán + quy tắc định tuyến (demo); hồ sơ cá nhân; «Đọc tất cả» thông báo. Lỗi API hiện trong popup, popup không đóng. Không hỏi xác nhận: copy / chia sẻ / mở Zalo, điều hướng, đánh dấu đã đọc từng thông báo, form công khai `/r/[slug]`, QR điểm danh: popup xác nhận trước, sau đó mới xác thực vị trí (lỗi vị trí vẫn hiện inline). Convention ghi trong `context/design-language.md` → «Xác nhận thao tác quan trọng».

- **MA · CTA bảo lưu trong drawer học viên:** tab Hồ sơ có nút **Xin bảo lưu** (mở modal `MaHoldRequestModal`, khóa sẵn học viên; quyền `canRequestHold`) và **Mua gói bảo lưu** ở tab Bảo lưu. Tab Bảo lưu: Duyệt / Từ chối (nhập lý do) / **Kết thúc sớm** (popup xác nhận) theo `canApproveHold`. Học phí có chip `#id` link sang `/collect-fees?installmentId=`; gói học hiện chip `#id` (chưa link: payload MA chưa có mã khóa để sang `/courses/view/?code=`). Code: `components/ma-student-drawer.tsx`, `components/ma-operations-actions.tsx` (`MaHoldRequestModal`).
- **Chip `#id` + link liên quan:** component `components/entity-ref.tsx` (`EntityRef`) hiện mã/id dạng chip và link tới chi tiết khi có `href`. Áp dụng: drawer học viên (gói, phiếu bảo lưu → `/holds?open=`, học phí), drawer lớp (id lớp), drawer giáo viên (danh sách lớp → `/classes?open=`), bảng bảo lưu (học viên → `/students?open=`, phiếu), chi tiết khóa MA (buổi → `/classes?open=`, GV → `/teachers?open=`).
- **Deep link drawer `?open=<id>`:** `/students`, `/holds`, `/teachers`, `/classes` mở drawer theo query `open` (mở lại từ URL, đồng bộ khi mở/đóng qua `lib/open-param.ts` → `setOpenParam`). MA dùng drawer thay trang `/classes/[id]`, `/teachers/[id]` (trang đó là Dexie demo).

- **Bảo lưu · gói bảo lưu bắt buộc (mọi học viên):** bỏ luật «gói ≥ 3 tháng được tặng bảo lưu». Mọi phiếu bảo lưu cần gói bảo lưu (SKU kind=hold) còn hạn, kiểm tra lúc **xin** và lúc **duyệt** (BE `HoldService`). Phiếu approved đã qua `to_day` không còn chặn xin đợt mới. Demo (Dexie) đồng bộ. UI: bỏ dòng tặng/gói lẻ, chỉ còn «có gói bảo lưu còn hạn». Backend test mới `CrmHoldTest` (8 nhóm case, PASS); testcase UAT-HLD-08…13 đã thêm.

- **Popup xác nhận thao tác quan trọng:** component `components/confirm-dialog.tsx` (`ConfirmDialog`: tiêu đề, nội dung hệ quả, nút danger/primary, lỗi trong popup). Áp dụng: Hủy gói (MA, bảng Subscription — hiện số buổi còn lại, thành tiền, 3 hệ quả: chuyển Đã hủy, void kỳ chưa đóng, không tự hoàn tiền; thành công → popup), Hủy buổi học (class drawer — nêu rõ không trừ buổi và lý do nếu có), Khóa tài khoản nhân viên và Xóa role (thay `window.confirm`). Nút «Hủy gói» không còn xuống 2 dòng (`whitespace-nowrap`).

- **Thông báo thành công · popup:** thay dòng chữ xanh inline bằng popup giữa màn hình (`components/success-popup.tsx`, store `stores/success-popup-store.ts` → `notifySuccess(msg)`), tự đóng ~2.6s, bấm nền/Esc/Đóng đều được. Áp dụng: ghi danh giữa khóa (MA + demo), bán gói (MA + demo), nhân viên (tạo/sửa/mật khẩu/vô hiệu hóa/kích hoạt/copy link), bulk học viên, hồ sơ cá nhân, chia sẻ (care/follow-up), KM đã tạo, điểm danh QR. Lỗi vẫn inline / system-error.

- **MA · Trạng thái học viên tính toán:** view SQL `v_student_states` (migration `2026_12_10_100002`) tính `computed_status` (`active` · `hold` · `expired` Hết gói · `no_package` Chưa có gói · `paused` · `trial` · `inactive`) + `active_remaining_sessions`. API `/students` trả thêm 2 trường, lọc `?status=` theo computed. FE bảng/drawer hiện trạng thái tính toán; form sửa không còn chọn Bảo lưu. Backend: `context/crm/student-states.md`.

- **MA · Chi tiết học viên (drawer):** `/students` bấm tên hoặc **Xem** mở drawer: tab Hồ sơ (liên hệ theo quyền, phụ huynh, ghi chú, nút Sửa, CTA **Ghi danh** → `/mid-course-enroll?student=` cho role có quyền bán gói), Gói học (`GET /students/{id}` → `subscriptions`, có CTA **+ Ghi danh gói mới**), Học phí (`GET /installments?student_id=`, chỉ role có quyền tiền), Bảo lưu (lọc `GET /holds` theo HV, chỉ role có `/holds`). `/mid-course-enroll` đọc `?student=` để chọn sẵn học viên. Bước 1 ghi danh: ô tìm nhanh theo tên / SĐT / email / mã HV thay dropdown (`components/student-quick-picker.tsx`). Code: `components/ma-student-drawer.tsx`, `components/ma-mid-course-enroll-view.tsx`, `lib/api/crm-students.ts` (`fetchMaStudentDetail`).

- **MA · Thông báo in-app (chuông header):** chuông MA gọi `GET /notifications/unread-count` (poll 60s + khi focus tab); badge số chưa đọc; mở popover → `GET /notifications` (30 mục mới nhất), click mục → `PATCH …/read` + điều hướng `link` (chỉ đường dẫn nội bộ `/…`), «Đọc tất cả» → `POST …/read-all`. Demo giữ chuông tĩnh. Chưa có push / tạo thông báo tự động từ module. Backend: `context/crm/notifications.md`. Kết quả test: `ma-uat-testcase-report-2026-12-04.md` §17. Code: `lib/api/crm-notifications.ts`, `lib/hooks/use-crm-notifications.ts`, `components/notification-bell.tsx`.

## 2026-12-09

- **Lịch quay · gắn khóa CRM (`course_id`):** BE cột nullable `course_id` + validate; trống `class_name`/`teacher` thì điền từ khóa. FE MA drawer chọn khóa (điền lớp/GV). Nhắc hẹn GV/HV: TODO. Docs `backend/context/crm/shoot-schedule.md`, UAT-SHT-08.
- **MA · Role optional theo merchant:** Boss tạo/đổi tên/xóa role riêng (`custom_roles` + API `/roles`); clone matrix từ base; 5 role hệ thống không đổi. FE `/settings/access` + `/staff`; quyền cứng resolve qua `base`. BE `CrmRoleGate`. Staff FormRequest dùng `CrmRoleGate::isAssignable` (không `Rule::in` cứng). UAT §16 trong `ma-uat-testcase-report-2026-12-04.md`.

## 2026-12-07

- **Skeleton screen:** preset `components/skeletons.tsx` (`Overview` / `PageList` / `Table` / `Calendar` / `Drawer`); gắn first-load MA cho overview, schedule, classes, courses, teachers, rooms, students, holds, attendance, shoot, finance×4; drawer class/teacher/student. Hooks `useFinanceData` / `useHoldsData` / `useAttendanceClasses` thêm `loading`. Docs `context/design-language.md`.
- **MA · `/menu` parity demo:** bỏ lưới phẳng; cùng user card · chi nhánh (API) · tab Quản lý/Hỗ trợ · section theo nhóm nav · Hỗ trợ Zalo + logout; boss thêm tile Tài khoản.
- **Mobile chrome · hết giật scroll:** bỏ đổi `padding-top` theo `navHidden` — luôn giữ `pt-[48px]` cho thanh search cố định; search/bottom vẫn ẩn bằng `transform`.
- **MA · Bottom tab 5 = Menu:** bỏ tab «Phân quyền» trên pill mobile; tab cuối luôn `/menu` (access vẫn trong lưới menu).
- **MA · Tổng quan + Lịch:** mở lại nav `/overview` · `/schedule` trong whitelist MA (`hasNav`); login/home MA → `/overview`; bottom tab MA có Tổng quan. `/schedule` đọc `useMaCatalogData`, kéo thả buổi → `PATCH /classes`, drawer MA; ẩn tạo buổi lẻ (demo only). `/overview` lấy catalog + finance API + tasks + holds; ẩn FeeRemind Dexie / nhãn sample; lead/attendance KPI trống nếu chưa có API tổng hợp.
- **Command Palette · MA API:** `command-palette.tsx` khi `maMode` fetch students/courses/classes/teachers/rooms/tasks (+ installments open nếu có quyền tiền) thay Dexie; href HV → `/students?q=` (seed ô tìm `MaStudentsView`); khóa → `/courses/view/?code=`; lớp/GV → list. Lead palette chỉ demo. Docs `data.md` / `pages.md`.
- **Header MA · search + palette:** hiện lại ô search (desktop/mobile), Ctrl+K, swipe mở palette, FAB — parity demo (trước đó MA chỉ nhãn «Tác vụ»).
- **Header MA · CTA đủ như demo:** bỏ chặn `!maMode` cho Thu học phí / Ghi danh giữa khóa / Báo cáo (vẫn theo role). Header desktop thêm `pr-6`, `flex-nowrap`, bỏ `flex-wrap` để cụm CTA + logout không bị cắt mép phải.
- **Docs-first CRM FE + backend:** thêm `AGENTS.md`, `context/*` (product/domain/flows/architecture/constraints/design-language/access), `.cursor/rules/docs-first.mdc`; viết lại `documentations/{README,overview,data}.md` + bổ sung `pages.md`. Backend: `context/crm/{attendance,holds,room-bookings}.md`, siết `AGENTS.md` + `context.mdc` + mục lục `crm.md`. Backlog ghi `constraints.md`: UAT-BUG-03 (đổi gói điểm danh), UAT-BUG-04 (nav courses vs GET API).
- **UAT-BUG-01 · phòng trên chi tiết khóa MA:** `course-detail-screen` load `fetchMaRooms` (trước đó MA `rooms=[]` từ Dexie → badge «No default room» / cột Phòng buổi trống dù API đã có `room_id`).
- **UAT-BUG-02 · điểm danh chọn ngày:** `/attendance` thêm date picker (mặc định hôm nay) thay vì filter cứng `today` — chọn được buổi ngày khác (vd. khóa UAT T4).

## 2026-12-04

- **Lịch quay · quyền theo ma trận:** BE `ShootScheduleService` bỏ danh sách role cứng; đọc + ghi kiểm tra menu `shootSchedule` trong `role_access` (`RoleAccessService::hasNav`, boss luôn được; mặc định Owner/Marketing có). FE `/shoot-schedule` `canEdit` = `hasNav(role, "shootSchedule")`, bỏ `canManageShootSchedule`. Xem `backend/context/crm/shoot-schedule.md`.
- **Lịch quay · API (MA):** BE bảng `shoot_schedules` + API `/shoot-schedules` (GET/POST/PATCH/DELETE, quyền boss/owner/marketing). Seed 29 dòng từ Excel khi tạo bảng. FE: `lib/api/crm-shoot-schedule.ts`, `lib/shoot-schedule-ops.ts`; chế độ MA đọc/ghi qua API, demo vẫn Dexie. Trang lịch quay cho MA: Boss/Owner/Marketing được thêm, sửa, đổi trạng thái, xóa. Xem `backend/context/crm/shoot-schedule.md`.
- **Lịch quay · drawer mở lại:** drawer tạo/xem/sửa tách thành component mount mỗi lần mở — fix nút “Thêm buổi quay” bấm lần 2 không mở (trạng thái đóng của `useOverlayClose` không reset).
- **Lịch quay · bảng:** bấm bất kỳ ô nào của dòng (hoặc Enter/Space khi focus dòng) mở drawer chi tiết; link “Mở clip” không mở drawer.

- **MA · Tài chính dùng chung UI demo:** 4 màn `/finance`, `/receivables`, `/revenue`, `/collections` dùng chung một component với demo. Dữ liệu qua `lib/finance/use-finance-data.ts` (demo = Dexie, MA = API map về shape `Installment`/`Payment`/`Student`). Xóa `ma-finance-overview-view`, `ma-revenue-view`, `ma-collections-view`, `ma-receivables-view`; thêm `components/ma-receivable-actions.tsx` (tạo khoản thu lẻ, hủy khoản chưa thu — chỉ MA). Ẩn link xuất phiếu `/receipt` khi ở MA. Học viên nhập tay (không có `student_id`) hiện tên qua id tạm `n:<tên>`.
- **MA · Tài khoản thanh toán:** sửa theo backend `payment_routes` (luật theo khoảng tiền + ưu tiên, không theo chi nhánh). Thêm `apiCreatePaymentRoute`, `apiDeletePaymentRoute`. Bỏ `apiVoidPayment` (backend chưa hỗ trợ hủy phiếu).
- **MA · Thu học phí:** honor `?student=` từ trang Công nợ (chọn sẵn khoản nợ của học viên).
- **MA · Tài chính · Padding card:** `Card` trong các view MA có `p-4` / `p-5` cho khớp demo.

- **MA · Mid-course enroll:** BE thêm `POST /subscriptions/mid-course` (tự tính buổi còn lại & học phí prorate từ SKU, tạo subscription gắn `student_id`). FE mở `/mid-course-enroll` cho MA (`lib/access.ts`), thêm `apiEnrollMidCourse` (`lib/api/crm-subscriptions.ts`) và `components/ma-mid-course-enroll-view.tsx` (chọn/tạo nhanh HV → chọn khóa còn buổi → chọn SKU & xác nhận).
- **MA · Students:** BE thêm bảng `students` + API CRUD `/students` (ẩn SĐT/email với `teacher`, xóa mềm sang `inactive` nếu đã có subscription; `POST /subscriptions` tự lấy tên HV khi truyền `student_id`). FE mở `/students` trong `lib/access.ts`, thêm `lib/api/crm-students.ts`, `components/ma-students-view.tsx`, đếm `/students` trên `useNavBadges`.
- **MA · Fix E2E bugs:** `AppShell` (`components/shell.tsx`) tải chi nhánh từ API `/branches` khi ở chế độ MA thay vì `db.branches` demo; `/courses` (`app/courses/page.tsx`) tải `fetchMaRooms()` để dropdown `Phòng (optional)` trong drawer tạo khóa và bảng khóa học hiện đúng phòng thật.
- **MA · Nav badges:** `useNavBadges` (`lib/nav-badges.ts`) lấy số đếm thật từ API (`/courses`, `/classes`, `/teachers`) theo chi nhánh khi ở chế độ MA thay vì đọc data demo Dexie.
- **MA · SKU & Subscriptions:** BE thêm bảng `skus` + `subscriptions` và API `/skus`, `/subscriptions` (snapshot giá/buổi/hạn khi bán; quyền ghi boss/owner/reception, đọc thêm accountant/marketing). FE `/subscriptions` khi đăng nhập MA: danh mục SKU (tạo, tắt/mở bán), bán gói cho học viên (tên tự nhập, khóa học, giảm giá), danh sách gói đã bán và hủy gói. Demo Dexie giữ nguyên. Lib: `lib/api/crm-skus.ts`, `lib/api/crm-subscriptions.ts`, `components/ma-subscriptions-view.tsx`; `lib/access.ts` (`canManageSku`, `canSellSubscription`, path MA).
- **MA · Rooms, Teachers & Classes:** BE thêm bảng `rooms` + `teacher_profiles` + API CRUD `/rooms`, `/teachers`, `/classes` (có check trùng phòng/GV và hỗ trợ `room_id`/`teacher_id` per session ở `generate-classes`). FE nối `/rooms`, `/teachers`, `/classes` + `ClassDrawer` / `TeacherDrawer` vào API khi đăng nhập MA (`lib/api/crm-{rooms,teachers,classes}.ts`, `lib/hooks/use-ma-catalog-data.ts`, mở path trong `lib/access.ts` + `/menu`).

## 2026-12-03

- **Lịch quay:** route `/shoot-schedule` (mục Vận hành, sidebar + `/menu`). Nav key `shootSchedule` + ma trận (mặc định Boss/Quản lý/Marketing) + path MA theo quyền nav. Tab **Lịch quay lớp**, **Dạng lịch** (lưới tháng, dùng chung bộ lọc).
- **Lịch quay · CRUD:** Dexie v11 bảng `shootSchedules` (seed một lần từ Excel). Thêm / sửa / xóa buổi, đổi trạng thái nhanh; thêm trạng thái `planned` (đã xếp lịch). Bỏ tab chụp profile. Chế độ MA: chỉ xem.

## 2026-11-09

- **MA · Course detail by code:** BE `courses.code` + `GET …/by-code/{code}`; FE `/courses/view/?code=` (static export, hết 404 id số). Demo vẫn `/courses/[id]`.
- **MA · Courses phân quyền:** `courses.actions` trên matrix + UI `/settings/access`; BE enforce create/edit/generate/activate/delete; cột `role_access.courses`.
- **MA · Generate classes API:** `POST …/generate-classes` body `{ sessions: [{ day, start?, end? }] }` (compat `days[]`); FE drawer gửi giờ từng buổi. **TODO** liên kết room. Docs BE `courses.md` / `access.md` + `ma-courses-api.md` / `ma-access.md`.
- **MA · Generate classes UX:** drawer danh sách từng buổi (bật/tắt + chỉnh giờ + reset giờ mẫu), lịch nhảy tới dòng, bulk theo tuần.
- **MA · Generate classes:** hub `/courses/[id]` CTA khi chưa sinh. Preview `course-generate-preview.ts`.
- **MA · Courses Slice 1:** BE `courses` + teachers/rooms pivot; API CRUD + activate/deactivate; FE list/tạo qua API. Tạo khóa **không** auto sinh buổi.

## 2026-11-08

- **Task media · PDF:** mô tả + comment nhận PDF (cùng slot ≤10 với ảnh); preview chip mở tab mới; BE `/media` `mimes` + `application/pdf`.
- **CI · typecheck:** `npm run typecheck` (`tsc --noEmit`) trước `next build` trong Pages workflow.
- **Tasks · quyền tạo ≠ xem all:** `canTouchTask` bỏ nhánh `create/delete` — chỉ see-all / assignee / verifier. Bật “Tạo tác vụ” không còn làm thấy/chạm mọi task.
- **MA session · đổi role online:** BE JWT lấy role/status từ DB; FE `syncMaSession` + refresh matrix khi focus / tasks·access·staff; khóa → 401 logout. Fix reload loop: AuthGate không boot lại khi sync profile; chỉ `set` user/revision khi data đổi; throttle sync 8s.
- **Phân quyền MA · refresh:** kéo lại `GET /access` khi focus tab hoặc vào `/tasks` · `/settings/access` — UI cập nhật sau Boss sửa, không cần login lại.
- **Lỗi API · popup toàn app:** `crmFetch`/`crmUpload` mở dialog — 4xx hiện message BE (fallback 403/404/422); 5xx kêu liên hệ support (Zalo); mạng = mất kết nối. `SystemErrorDialog` + `system-error-store`.
- **Phân quyền · Integrate MA:** bảng BE `role_access` + `GET/PUT /access`; `TaskService` enforce matrix; FE sync MA. API **không** tự tạo bảng — cần migrate. Docs `ma-access.md`, BE `access.md`.
- **Phân quyền · Tác vụ UX:** tách 3 nhóm — phạm vi xem list · CTA toàn studio · trên từng task; nhãn `Tất cả tác vụ` / `Việc mình làm`.
- **Phân quyền · Tác vụ (FE UI):** `/settings/access` khối **Tác vụ**; mặc định Admin & staff = `mine` + status + comment; chỉ Boss sửa ma trận.

## 2026-11-06

- **Task ảnh:** thumbnail mô tả / comment / preview bấm được; lightbox full màn (trước, sau, đếm, Escape không đóng drawer). `components/task-image-gallery.tsx`.
- **Lightbox mobile:** vùng chạm trái/phải luôn trên ảnh; ảnh chưa tải không chặn chuyển ảnh, có spinner.

## 2026-11-05

- **Tasks Done (FE):** chỉ **boss** hoặc **người kiểm tra** (không gồm owner/Quản lý). UI: banner amber, badge cột Done, option khóa.
- **Nhóm việc (FE):** chỉ **boss** / **owner (Quản lý)** tạo·sửa·xóa nhóm (`canManageTaskParents`).
- **Media upload:** FE nén/resize ảnh trước upload (max cạnh 1920px, JPEG ~0.72) qua `compress-image.ts` trong `apiUploadMedia` — task mô tả + comment.
- **MA media upload:** BE `/crm/{org}/media` nâng giới hạn ảnh **5MB → 20MB** (task mô tả / comment). Bill thu học phí vẫn 1,5MB ở FE.
- **Docker media:** PHP `upload_max`/`post_max` **25M** + nginx body 25m + fastcgi timeout 120s (tránh ảnh ~14MB treo `network` khi Lưu).

## 2026-11-03

- **Tasks loading UX:** upload ảnh comment/mô tả `Promise.all` song song; nút hiện `common.uploading` + overlay spinner trên preview. Skeleton đầy đủ list/board/parent lần đầu (`loading && empty`) và skeleton hàng activity trong drawer; `Skeleton` trong `ui.tsx`.
- **Task mô tả:** nhãn Mô tả; textarea lớn; `note_image_urls` ≤10 ảnh (MA upload R2 khi lưu).
- **MA comment nhiều ảnh:** `image_urls[]` (≤10); chọn multiple + preview lưới; upload song song rồi gửi comment.
- **MA comment ảnh R2:** `POST /crm/{org}/media` → bucket `crm` / folder slug tên org; comment nhận `image_url`/`image_urls`; drawer đính kèm + preview. Lỗi upload/API không còn giả dạng “Nhập nội dung…”.
- **MA unauthorized → login:** `crmFetch` thiếu JWT hoặc HTTP 401 → logout + redirect `/login` (không còn hiện chữ `unauthorized` trên `/tasks`).

## 2026-11-02

- **Tasks activity (Jira):** drawer tab Tất cả / Comment / Lịch sử. BE `task_activities` + `GET /tasks/{id}` gộp comment và đổi field. Tự ghi khi tạo / PATCH / đổi status (kể cả kéo board). Demo Dexie append `activity`.
- **Tasks nhiều người phụ trách:** một việc gán nhiều staff (`assigneeIds` / API `assignee_ids`). Drawer checklist; list/board stack avatar. Filter khớp nếu một người trong list. Scope xem/sửa: mình là một assignee hoặc verifier. Cột `assignee_id` = người đầu.

## 2026-10-25

- **Tasks:** bỏ nút Group (group-by assignee/parent); list + board cố định theo trạng thái. Nhóm việc vẫn qua **Nhóm việc**.
- **Tasks parent:** nút **Nhóm việc** + drawer tạo/sửa/xóa; thẻ parent luôn hiện (màu hash + tiến độ).
- **Tasks comment:** textarea xuống hàng, `pre-wrap`; Ctrl+Enter gửi. Ảnh R2 chưa làm.
- **Tasks input màu:** ưu tiên / hạn / nhóm việc phân biệt như status.
- **Tasks status màu:** todo xám · in progress sky · verify brand · feedback amber · done xanh (`taskStatusClass`) — List select, Board header, drawer.
- **Tasks List:** click cả hàng mở drawer; select trạng thái không mở (stopPropagation).
- **Tasks comment:** mở drawer MA gọi `GET /tasks/{id}` để hiện lịch sử comment (list không trả comments).
- **Tasks filter:** drawer kiểu Google Calendar như `/schedule` (`TaskFilterDrawer` + `filter-checklist.tsx`); multi-select người nhận / trạng thái / ưu tiên / nhóm / quá hạn; bỏ dropdown + hàng avatar.
- **Loading / API:** SoT `context/design-language.md` — `Button` `busy` + `Spinner`; gắn tạo/sửa task, comment, parent, đổi status, staff, profile, login MA.
- **App ghim / cache:** `scripts/write-build-id.mjs` + `BuildUpdateGuard` — Pages không set Cache-Control HTML; standalone reload khi `build-id.json` đổi.
- **ENV prod:** `.env.production` → `NEXT_PUBLIC_CRM_API_URL=https://api.dolphin-software.io.vn` (bake lúc build). Local vẫn `.env.local` / `.env.example` → localhost.
- **Avatar màu:** staff CRM `avatar_color` (palette Jira) gán lúc tạo; login/staff/me trả về; shell/menu/tasks dùng màu đó.
- **Login MA:** logo `public/brand/ma-dance-studio.jpg` trên form ma-login + ô chọn MA.
- **Role kế toán** (`accountant`); task **người kiểm tra** (`verifierId`); list task: boss/owner xem all, còn lại assignee|verifier; profile MA `PATCH /me`.
- **Profile:** click avatar (sidebar / header / `/menu`) → modal sửa họ tên · SĐT · email. MA gọi API; demo local.
- **MA Staff quản lý:** `/staff` — sửa · đổi mật khẩu · khóa (`inactive`) · gán `branch_id` · chia sẻ sheet; nút **Tạo nhanh** mật khẩu `ma@`+4 số. Docs `ma-staff.md`.
- **MA Boss tạo TK:** menu `/staff` chỉ boss (`authMode=ma`); form tạo username/password/role → `POST /crm/{org}/staff`. Nav sidebar + bottom 2 tab. Docs `ma-staff.md`.
- **MA Tasks API:** `/tasks` khi `authMode=ma` gọi BE `/crm/{org}/tasks|task-parents|staff|branches` (JWT); demo vertical vẫn Dexie. Actions nhánh MA trong `lib/actions.ts`.

## 2026-10-24

- **MA nav:** `authMode=ma` → chỉ **Tác vụ** (sidebar / bottom / menu / guard path); ẩn CTA header, Zalo FAB, command palette; home = `/tasks`.
- **Login MA → API:** form username/password gọi `POST /crm/login` (`NEXT_PUBLIC_CRM_API_URL`); bỏ checklist tài khoản nhanh. Lưu JWT + org localStorage. Vertical demo vẫn PIN Dexie.
- **Login MA (UI):** ô **MA** trên màn pick; `authMode` `demo`|`ma`; AuthGate cho MA không cần vertical (tạm boot shell `nhay`).

## 2026-10-23

- **Header mobile:** thêm CTA logout (icon) cạnh VI/EN.
- **Ask Dolphin overview:** bỏ sticky / ẩn khi scroll — nằm cố định trong flow trang; chrome scroll chỉ còn search + bottom nav + FAB palette.
- **FAB palette mobile:** hiện trên mobile (trên bottom nav), **ẩn/hiện cùng** menu khi scroll; desktop giữ cố định. `.crm-cmd-fab` không set `display` (tránh ghi đè utility).
- **Mobile chrome:** tab Tổng quan = logo Dolphin; thanh search AI nhích lên nhẹ và **ẩn/hiện cùng** bottom nav khi scroll.
- **Lĩnh vực beauty:** thêm `spa` · `nails` · `salon` · `massage` (seed `data/{id}/`, DB riêng, chọn trên `/login`).
- **Login gộp chọn lĩnh vực:** `/login` một trang — chọn lĩnh vực → loading Dolphin ~1s (logo + vòng progress) → form PIN. `/choose-vertical` redirect. AuthGate cho vào `/login` khi chưa có vertical; event `dolphin-crm-vertical` khi đổi lĩnh vực.

## 2026-10-19

- **Hướng dẫn `/guide`:** sơ đồ **một workflow** liên tục (không chia 3 section) + rẽ Có/Không: mua Sub → còn nợ? → còn hiệu lực? → học/điểm danh → hết buổi? → renew.
- **Link CTA static export:** `generateStaticParams` cho `/campaigns/[id]` + `/r/[slug]` (seed 17c) — fix Pages `output: export` build.
- **Link CTA UI:** `/campaigns` lưới ô kiểu Overview (`crm-card-elev` + `crm-kpi-*`) — desktop **3 ô/hàng**; tile kênh, Click/Lead/%, Copy / Pause.
- **Link CTA seed 17c:** 14 post; mỗi post sinh đúng `leadCount` lead gắn `postId`/`linkSlug`/`channel` (~127 lead CTA + 20 lead quầy). KPI list = số lead thật trên chi tiết / filter Chăm sóc.
- **Link CTA list densify:** `/campaigns` dạng 1 dòng (tên · kênh · slug · metric · copy); số click/lead/% nổi (tabular, brand cho lead/%). Seed **17b** — 8 post đa kênh (1 paused).
- **Link CTA / Social tracking (slice A):** tạo link tại `/campaigns` (Tuyển sinh), landing public `/r/[slug]` (không login, không shell), lead gắn `channel` / `postId` / `linkSlug`. Bảng Dexie `socialPosts` + `linkEvents` (v10), seed **17a** (2 post demo). Filter post trên Chăm sóc. Quyền: Boss / Quản lý / Marketing (`campaigns` trong ma trận).
- Semantic màu tách brand: bỏ remap `emerald→brand`; Badge `info` = sky; nav badge đếm = slate, nợ = rose, lead = amber; stage lead có tone riêng; modal thu thành công dùng green. Brand tím chỉ chrome (CTA/nav active).
- Command Palette AI-style (Ctrl+K): popup giữa màn + neon viền; desktop FAB trên Zalo; **mobile bỏ FAB** — vuốt lên từ đáy mở palette (hoặc ô tìm header); Gợi ý · Hành động · Gần đây.
- Tổng quan densify: hàng **3 cột** (task · HV mới · khóa sắp hết/khẩn); **6 KPI một hàng** `lg:grid-cols-6`. Typo KPI fluid `.crm-kpi-*` (`clamp` rem+svw — label~1rem / value~1.5rem max). Ask Dolphin thu gọn; bỏ search dưới greeting (Ctrl+K). Docs `design-language.md`.
- Lịch `/schedule` và lịch phòng (`room-calendar`): palette **xám–trắng** (`--cal-*` / `.crm-cal-*`) — bỏ mint/lavender/sky; ô trống gần trắng, buổi xám nhạt, thẻ buổi nền trắng + viền xám. Không dùng `emerald-*` (remap brand).
- Lịch: **vạch giờ hiện tại** trên cột hôm nay; thẻ buổi theo đồng hồ — đang diễn ra (đậm + chip), đã qua (mờ), sắp tới (trắng). Helper `sessionTimePhase` / `nowLineInHour` trong `lib/schedule.ts`.
- Tổng quan: KPI tách primary/secondary (trước đó từng gộp 6 metric một hàng; FeeRemind trong thẻ học phí chờ). List buổi hôm nay / cảnh báo / top khóa / hoạt động dạng hàng dày (badge, bar, avatar).
- Tổng quan: dưới lời chào hiện **task gần nhất** (ưu tiên việc của tôi → quá hạn → hạn sớm → priority) + CTA `/tasks`.
- Chăm sóc: CTA Zalo / Chia sẻ mã mở **popup preview** (sửa nội dung) rồi mới share sheet / Zalo (`SharePreviewDialog`).
- Điểm danh: hai luồng — `/attendance` lễ tân điểm hộ (UI gọn hơn + link QR); `/qr-attendance` tự check-in với geofence demo (`Branch.lat/lng/checkInRadiusM`, seed **16a**) + nút giả lập tại trung tâm.
- Popup/drawer detail: animation mở/đóng (`crm-drawer-*` / `crm-modal-*`, helper `CrmDrawerShell` / `CrmModalShell`) cho class / teacher / task / lead / filter / tạo khóa / summary điểm danh / care modals.
- Sidebar desktop nền `#030a12`, chữ sáng, hover `white/10`. Toggle ma trận Phân quyền có hover scale/sáng.
- **Phân quyền 5 vai trò:** Boss · Quản lý · Lễ tân · Giáo viên · Marketing. Dexie `roleAccess` (v9), mặc định `access-defaults.ts`, store hydrate lúc boot. Trang `/settings/access` (desktop bảng / mobile chọn role). Sidebar + `/menu` + guard path + tab hồ sơ HV / Phòng / hub Khóa theo ma trận. Seed v15a: Boss PIN `9999`, Marketing PIN `5555`. Docs: `context/access.md`.
- **Phiếu xác nhận học phí** (`/receipt?id={paymentId}`): trang A4 print-ready tiếng Việt theo mẫu MA Dance — đầu trang studio + chi nhánh + email, số phiếu `{MÃ}{yy}.{mm}.{seq}` (mã = 2 chữ cái đầu tên studio, sinh lúc thu tiền, lưu `Payment.receiptNo`), thông tin HV (hình thức/phương thức TT), bảng Gói · Học phí · Phải thu · Đã đóng · Còn lại, bằng chữ (`lib/number-words.ts`), note 4 mục, 3 chữ ký (Ngườờ tư vấn để trống — TODO). Nguồn: `lib/receipt.ts` buildReceipt từ Payment + Subscription + Installment; `Payment` thêm `receiptNo` + `actorId` (ngườI lập phiếu); settings seed thêm `email`.
- CTA xuất phiếu 3 nơi: success modal **Thu học phí** (thay popup in tối thiểu cũ — bỏ `printReceipt`), từng dòng **Lịch sử thu** (`/collections`), tab Thanh toán trong hồ sơ học viên. Nhãn `money.exportReceipt` (vi/en); bỏ key `money.print` + `money.receipt` không còn dùng.
- Drawer chi tiết bên phải (bộ lọc lịch, tạo buổi lẻ, hồ sơ buổi/học viên/giáo viên/khóa, bảo lưu, promotion, tác vụ, chăm sóc): mobile còn **80% chiều rộng** thay vì full màn; desktop giữ max-width cũ.
- Lịch `/schedule`: thay 4 dropdown lọc bằng nút **Bộ lọc** + drawer kiểu Google Calendar (`components/schedule-filter-drawer.tsx`). Multi-select theo giáo viên / phòng (nhóm subheader theo cơ sở) / khóa / trạng thái; không tick mục nào = tất cả; checkbox bo 8px tô màu palette gán theo hash id; nhóm >6 mục có Hiện thêm / Thu gọn; nút Bộ lọc có badge số nhóm đang lọc; footer đếm buổi đang hiển thị. i18n vi/en (`filter*` trong `lib/copy.ts`).
- Mobile: bỏ hamburger + drawer kéo trái. Bottom nav đổi tab Support thành **Menu** → mở trang `/menu` (giữ header + bottom nav). Desktop giữ sidebar và FAB support.
- Trang `/menu` kiểu SSI iBoard: thẻ người dùng, chọn cơ sở, segmented tab Quản lý / Hỗ trợ; nhóm nav là thẻ trắng lưới icon 3 cột (icon tile 48px). Giáo viên được vào `/menu` (TEACHER_PATHS).
- Tách SoT danh mục nav sang `lib/nav.ts`, badge sang `lib/nav-badges.ts` (dùng chung sidebar + `/menu`).

## 2026-10-16

- Redesign UI theo phong cách SSI iBoard: nền app tint lavender `#f6f5fc`, khối trắng bo 12–16px + bóng mềm (`crm-card-elev`), badge pill, nút primary có bóng brand.
- Đổi màu chủ đạo sang `#5d5cc4` (hover `#4948a4`, nền nhấn `#f1f1f9`); cập nhật `themeColor`, `manifest.webmanifest`, `lib/vertical.ts`.
- Sidebar desktop và menu hamburger đổi sang nền sáng: item active nền `--nav-active` bo 12px, icon `--brand-600`; bỏ nền tối `#1c1c2a`.
- Thêm utility `.crm-icon-tile` / `.crm-gradient` / `.crm-card-elev`; banner Dolphin AI trên Tổng quan dùng gradient brand.
- Sweep toàn bộ `rounded-[5px]` → `rounded-xl` (12px); drawer, dialog, input đồng bộ.

## 2026-10-14

- Màu chủ đạo `#5b42eb` cho nút, tab, link và vòng Ghi danh.
- Thanh dưới mobile: bỏ Tài chính và nút + cố định. Ghi danh nằm giữa và luôn nhô lên. Giáo viên giữ Điểm danh ở giữa.
- Màu chủ đạo `#6d35ca`. Thanh dưới mobile là viên trắng nổi: mục đang chọn là vòng tròn tím nhô lên, icon trắng.
- Đăng nhập: không tự mở popup tải app. Nút đáy là Download App. Chỉ máy không cài được mới mở ảnh hướng dẫn khi bấm.
- Đăng nhập: nút đáy “Thêm vào Màn hình chính”. Chrome mở hộp thoại cài. Máy không hỗ trợ thì mở ảnh hướng dẫn. Đã mở từ icon thì ẩn nút.
- Một màu chủ đạo `#9f16f9` cho nút, tab, link và FAB. Đổi lĩnh vực không đổi màu chrome.
- Tổng quan desktop: popup Nhắc Zalo phủ cả màn, không còn kẹt trong thẻ học phí. Link QR xuống dòng.
- Đăng nhập: popup hướng dẫn tải app mở sẵn. Đóng được; vào lại trang thì mở lại.
- Tổng quan mobile: lời chào và ô tìm đứng đầu, biểu đồ doanh thu nằm ngay dưới.
- Tổng quan mobile: biểu đồ doanh thu đứng đầu và mở sẵn. Phễu vẫn thu gọn.
- Học viên mobile: nút tròn cam ghi danh, phía trên thanh dưới. Chỉ quản lý và lễ tân. Desktop giữ nút header.

## 2026-10-13

- Tổng quan mobile: phòng trống, biểu đồ, phễu, top khóa và hoạt động gần đây thu gọn. Bấm tiêu đề để mở. Desktop vẫn mở.
- Tổng quan: biểu đồ doanh thu là số cố định T1–T12, không còn nút 7 ngày / 30 ngày.
- Tổng quan mobile: biểu đồ doanh thu lên đầu trang. Desktop giữ thứ tự cũ.
- Tổng quan mobile: so sánh cơ sở là thẻ dọc, không kéo ngang. Desktop giữ bảng.
- Học viên mobile: nút X cùng hàng với tên, góc phải panel. Bấm X đóng và về danh sách.
- Thu học phí mobile: hai ô ngày xếp dọc, không tràn thẻ. Lịch mở drawer buổi học đầy đủ. Thanh dưới cao hơn, ẩn khi cuộn xuống và hiện khi cuộn lên. Tổng quan khóa trên mobile: một hàng 3 thông số, một hàng 2 thông số.
- Thu học phí: ô tìm học viên đứng trước. Lọc ngày và hình thức nằm trong Lịch sử thu. Ô ngày trống hiện `mm/dd/yyyy`.
- Tác vụ: thanh lọc gồm ô tìm, avatar người nhận, nút Lọc (có số điều kiện) và nút Nhóm. List và board theo trạng thái, người nhận hoặc nhóm việc.
- Header desktop hiện Điểm danh, Đăng ký và Báo cáo. Tổng quan thêm danh sách buổi chuyên cần thấp và giáo viên dạy từ 3 buổi hôm nay.
- Buổi học hiện giáo viên phụ. Khóa và buổi học phân trang 20/50/100. Ghi chú học viên lưu tên người viết.
- Cổng vào không kẹt “Đang mở studio…”. Chưa đăng nhập thì vào chọn lĩnh vực hoặc đăng nhập ngay. Quá 3 giây có Thử lại và Về đăng nhập. Quá 5 giây vẫn vào app.
- Tổng quan: bảng so sánh cơ sở (buổi hôm nay, chuyên cần, doanh thu, còn nợ).
- Học viên: drawer rộng 420px. Header có mã, số bấm để copy, Thu phí, Ghi danh lại và menu. Công nợ mở đúng tab Thanh toán.
- Công nợ: tuổi nợ 0–30, 31–60, 61–90, trên 90 ngày.
- Danh sách học viên chọn 20 / 50 / 100 mỗi trang. Hủy buổi không trừ buổi.
- Tổng quan mobile: biểu đồ doanh thu luôn hiện, mặc định 7 ngày, có vùng tô dưới đường. Phễu tuyển sinh vẫn bấm Hiện để mở.
- Thanh dưới mobile: bỏ Thêm. Ô thứ năm là Support, mở Zalo founder. Menu đầy đủ vẫn ở hamburger.
- Menu hamburger trên mobile trượt từ mép trái ra khi mở và trượt vào khi đóng.
- Mua / gia hạn: nút tạo nằm cùng hàng Học viên, SKU và Khóa.
- Chăm sóc: thẻ sinh nhật có Chia sẻ mã. Trạng thái Chưa chăm sóc, Đã gửi Zalo, Đã gửi mã giảm giá.
- Chăm sóc: đóng popup mã sinh nhật thì thẻ học viên vẫn hiện tên chương trình và mã vừa tạo.
- Chăm sóc: sinh nhật tách Hôm nay và Sắp tới. Lưu mã xong popup hiện chương trình vừa tạo và nút Chia sẻ Zalo.
- Chăm sóc: khối Việc cần nhắc hiện sinh nhật trong 7 ngày. Tạo mã nhanh mở preview để sửa rồi lưu (chỉ quản lý). Lễ tân sao chép mã. Cùng thẻ có Gọi, Zalo và Mở học viên.
- Menu: trang Điểm danh QR chỉ làm sáng mục QR. Sheet Thêm trên mobile không lặp Tổng quan, Học viên, Điểm danh và Tài chính đã có ở thanh dưới.
- Danh sách học viên desktop bỏ nút Hồ sơ. Bấm dòng vẫn mở drawer.
- Mua / gia hạn subscription: hiện học phí SKU, khuyến mãi và số còn lại. Tiền mặt hoặc chuyển khoản thu ngay. Nợ chỉ ghi công nợ. Ghi danh giữa khóa vẫn thu sau, qua Thu học phí.
- SKU: plan mẫu đổi tên thành SKU. Form tạo có thời lượng (tháng) và số buổi trong thời lượng đó. Tháng không còn tự tính từ số buổi.
- Promotion seed: đủ case tự áp dụng (phần trăm, số tiền, buổi, thứ, ngưỡng), mã OR, mã AND, sắp tới và đã tắt. Học phí trong mẫu là của studio.
- Promotion: danh sách và form chương trình. Điều kiện cùng lúc. Mã không, mã OR, hoặc mã AND. Ghi danh và thu phí chọn một chương trình, hiện học phí gốc và số còn lại. Kỳ đã thu không tính lại.
- Tổng quan mobile: Việc hôm nay lên trước biểu đồ doanh thu. Biểu đồ thu gọn, bấm Hiện để mở. Desktop giữ thứ tự cũ và biểu đồ mở.
- Học viên mobile: vuốt trái một hàng để Gọi, Zalo hoặc Điểm danh. Giáo viên chỉ thấy Điểm danh.

## 2026-10-12

- Nhóm Tài chính: mục Tổng quan chỉ sáng khi đang ở trang Tổng quan. Lịch sử thu, Doanh thu và các trang khác không kéo theo mục đó.
- Menu hamburger trên mobile rộng 80% màn hình, bám trái. Bấm vùng mờ bên phải để đóng.
- Đổi trang: menu, header và thanh dưới đứng yên. Chỉ vùng nội dung hiện dần. Không còn màn “Đang mở studio…” mỗi lần bấm menu.
- Đổi tab: hàng tab đứng yên. Chỉ nội dung hiện dần và nhích lên nhẹ. Áp cho hồ sơ học viên, hồ sơ giáo viên, chi tiết khóa, phòng và bảo lưu.
- Hồ sơ học viên: khối Thông tin cá nhân trên tab Tổng quan. Quản lý và lễ tân sửa họ tên, ngày sinh, điện thoại, email, phụ huynh. Giáo viên không thấy số và không sửa.
- Ẩn thanh cuộn ngang. Thanh dọc vẫn 4px, màu brand pha 35%.
- Footer căn giữa. Menu hamburger trên mobile rộng hết màn hình.
- Footer đi sau hết nội dung trang, không còn nằm giữa danh sách khi cuộn.
- Thanh dưới: tab đang chọn nền brand nhạt. Badge Học viên và Tài chính. Tab Thêm mở sheet từ dưới.
- Sidebar: mục đang chọn nền trắng, viền trái brand. Nhãn nhóm sáng hơn.
- Header desktop: chỉ Thu học phí và Điểm danh. Đăng ký và Báo cáo vào menu ⋯.
- Tổng quan mobile: phễu tuyển sinh thu gọn, bấm để mở.
- Học viên trống: “Chưa có học viên nào” và nút Thêm học viên.
- Header mobile một hàng 56px: hamburger, ô tìm “Tìm học viên, buổi…”, pill VI/EN. Đăng xuất chuyển vào menu. Desktop giữ CTA và nút đăng xuất trên header.
- Footer cuối vùng cuộn: Dolphin Software, motto tiếng Anh, link dolphin-software.io.vn. Thanh dưới mobile vẫn giữ. Màn đăng nhập không có footer.
- PWA giống POS: `manifest.webmanifest` (`display: standalone`) và `appleWebApp`. Mở từ icon Màn hình chính thì không còn thanh Safari. Không gắn service worker — POS cũng tắt plugin đó khi build Pages.
- Thu học phí: nút Chia sẻ trên QR chuyển khoản mở share sheet ngay (QR demo kèm ảnh; QR SePay kèm link trong nội dung). Không share được thì copy. Gửi Zalo vẫn là nút riêng.
- Vận hành hôm nay: nút Nhắc Zalo trên thẻ Học phí chờ thu, kèm số học viên. Tin nhóm theo tài khoản nhận. Chia sẻ theo kiểu POS (share sheet, không được thì copy và mở Zalo).
- Thu học phí: bỏ hình thức QR. Nút CK đổi thành Chuyển khoản. Ảnh QR SePay vẫn hiện khi chọn Chuyển khoản.
- Header desktop: nút Thu học phí (brand) đứng trước Điểm danh, mở `/collect-fees`. Giáo viên không thấy.
- Seed 14d: ba tài khoản SePay mẫu (MBBank, ACB, Vietcombank) và luật theo giá gói 1 tháng, 3 tháng, 6–12 tháng. Số tài khoản là số giả.
- Bỏ nút sáng/tối. Sidebar desktop và menu Thêm trên mobile nền `#1c1c2a`. Trang và thanh dưới vẫn sáng.
- Sidebar: Học viên, Khóa học, Buổi học và Giáo viên hiện số đang hoạt động bên phải, theo chi nhánh đang chọn. Buổi học đếm upcoming và ongoing.
- Tài chính: trang Tài khoản thanh toán. Owner cấu hình tài khoản SePay và luật theo số tiền. Thu chuyển khoản / QR dùng tài khoản khớp số tiền; chưa có tài khoản thì QR demo. Đối soát webhook: TODO.
- Tổng quan: bỏ dropdown kỳ trên khối Doanh thu. Thẻ doanh thu cố định theo tháng này. Nút 7 ngày / 30 ngày của biểu đồ vẫn giữ.
- Header bỏ nút Ask Dolphin. Mục sidebar và banner Tổng quan vẫn mở `/dolphin-ai`.
- Tab hồ sơ học viên, giáo viên và khóa: chữ đen, hàng có gạch dưới, tab đang chọn gạch màu brand. Icon Gọi / Zalo / Thu phí / Thêm nền trắng có viền.
- Lịch mobile: select lọc thành lưới 2 cột; Tuần trước/sau một hàng, Theo phòng/giáo viên/chi nhánh một hàng. Nút ngày khi đang nhóm thì kéo ngang riêng.
- Thẻ số `--panel` là `#f7f7f8a1`. Thanh cuộn dày 4px, màu brand pha 35%.
- Ô tìm nền `#F7F7F8`. Khối danh sách, biểu đồ và form nền trắng. Chỉ thẻ số overview nền xám trắng. Mỗi hàng overview 4 thẻ: Tổng quan bỏ Phòng trống; Học viên bỏ thẻ Đang bảo lưu (chip lọc còn); Tài chính bỏ Quá hạn và Sắp đến hạn.
- Nền app trắng. Thẻ, nút, ô nhập và chip bo 5px. Bỏ box-shadow; khối nội dung dùng nền xám `#F5F5F5` (`--panel`). Avatar, icon tròn, thanh tiến độ và FAB giữ hình tròn.
- Học viên: thêm thẻ Mới (30 ngày) và Đang bảo lưu. Bấm thẻ lọc danh sách. Desktop năm thẻ một hàng.
- Chrome theo lĩnh vực: nhảy cam, Anh xanh dương, nhạc tím, bơi xanh nước. Nút, tab đang chọn, link và FAB dùng `--brand-*`. Icon KPI và avatar học viên giữ màu riêng.
- Học viên, hồ sơ (tab Tổng quan), tài chính và Vận hành hôm nay dùng cùng thẻ KPI: hai cột, icon tròn nhiều màu, số lớn.
- Tổng quan: mobile hai KPI một hàng; icon tím / xanh / đỏ / vàng; nền trang trắng, ô tìm xám, tím chỉ ở banner Ask Dolphin và nút đang chọn.
- Skin PeopleHub: nền lavender, nút pill và active tím `#6D4AFF`. Login, tổng quan (KPI icon tròn), danh sách học viên (chip tím) và hồ sơ học viên theo mock. Avatar học viên giữ màu dữ liệu.
- Học viên: danh sách trống tách “chưa có học viên” (lời dẫn + ghi danh) và “lọc không khớp” (Xóa lọc). Sidebar: nhãn nhóm đậm hơn; badge số lead đang mở (Chăm sóc) và học viên còn nợ theo chi nhánh (Thu học phí).
- Khóa: desktop thêm giáo viên, chi nhánh, phòng, sĩ số, số buổi, level, trạng thái. Buổi học: cột Học viên có thanh tiến độ (đen / vàng từ 80% / đỏ từ 95%). Giáo viên: buổi trong tuần, số học viên đang dạy, bộ môn; SĐT chỉ với quản lý và lễ tân.

## 2026-10-11

- Theme trắng / đen: nút và active `#111111`, nền trắng. Tổng quan thêm thẻ Học viên mới kèm `% so với tháng trước`. Danh sách học viên: cột Tỷ lệ có mặt; 3 cột đầu hẹp hơn.
- Học viên: drawer trượt vào/ra; tab chi tiết kéo ngang nhưng ẩn thanh cuộn. Danh sách desktop thêm khóa, giáo viên, chuyên cần, buổi còn, thanh toán, liên hệ và nút Hồ sơ.
- Tổng quan: Vận hành hôm nay ngay dưới 3 thông số; Hoạt động gần đây còn 5 dòng cho ngang Top 5 khóa. Học viên: drawer cố định như giáo viên; desktop thêm cột khóa, giáo viên, buổi còn, điểm danh, trạng thái (công nợ nếu được xem). Ẩn nút ghi danh tròn trên desktop.
- Tổng quan: biểu đồ ngay dưới 3 thông số. Lịch tuần: lưới giờ × ngày giống lịch phòng. Học viên: 3 KPI nằm trong cột danh sách để hồ sơ lên cùng hàng. Thanh cuộn mỏng hơn. Nút ghi danh desktop không đè nút hỗ trợ.
- Bố cục PeopleHub (không chỉ đổi màu): Học viên là hàng avatar + chip + FAB, hồ sơ có header icon; Tổng quan là lời chào + tìm + 3 KPI + buổi sắp tới; Điểm danh chọn buổi bằng thẻ; Khóa / giáo viên / bảo lưu là danh sách thẻ.
- Skin: primary tím `#7C3AED`, nền `#F8F7FC`, thẻ bo 18px, badge pill. Mobile bottom: Tổng quan · Học viên · Điểm danh · Tài chính (giáo viên: Tác vụ) · Thêm. Quy tắc: `context/design-language.md`.

## 2026-10-10

- Phòng: select lịch có **Tất cả**; option ghi `[chi nhánh] tên phòng` (lịch phòng, lịch, buổi học).
- Tác vụ: giáo viên xem mọi việc (chỉ sửa việc của mình); lọc **Người phụ trách** (mọi người / của tôi / từng nhân sự kèm vai trò); avatar trên bảng; tiến độ nhóm (Done/tổng, hạn sớm nhất); hạn đỏ nếu quá hạn, vàng nếu trong 2 ngày.
- Học viên: KPI bấm lọc (Tổng / Mới / Đang học / Cần chăm sóc / Còn nợ), preset buổi còn, thêm lọc, bulk nhắn + giao follow-up, bảng GV / % điểm danh / số dư / menu ⋮, panel tab không cắt chữ (Tổng quan · Khóa · Điểm danh · Thanh toán · Bảo lưu · Ghi chú). Giáo viên không thấy SĐT và học phí.
- Tổng quan: việc đến hạn hôm nay theo ưu tiên + phòng trống theo khung giờ.

## 2026-10-09

- E1 Shell Edu craft: Ctrl+K command palette · breadcrumb · Ask Dolphin · Light/Dark · gray pill nav + orange accent bar · wordmark **Dolphin Edu CRM** · header densify (search / theme / VI·EN / bell / avatar). CTA vẫn cam POS.
- Phase C+D UX: Overview KPI/đường dẫn `/attendance` `/receivables` + sĩ số buổi qua `classStudents`; điểm danh roster theo buổi + bulk/undo/summary (giữ); Teacher backup tự mở khi tạm nghỉ; Holds i18n + rule check; Enroll rule banner + chỗ trống; Finance KPI clickable; Follow-up filter i18n + cold badge.
- Phase A+B UX: terminology Khóa/Buổi; nav active soft orange; Students cột Course (`courses.find`); slug EN mới `/mid-course-enroll` `/follow-up` `/collect-fees` `/receivables` `/qr-attendance` `/room-bookings` (+ redirect legacy); Course create drawer + preview `sessionDates`; Classes filter đầy đủ + session drawer (roster/điểm danh/đổi GV·phòng/hủy/conflict).
- Phòng: tab **Lịch phòng** (tuần / ngày / tháng) — trống vs lớp vs thuê ngoài từ Class + bookings; danh sách CRUD giữ nguyên.
- Pages export: `generateStaticParams` trên mọi `/[id]` (seed ids + class `{courseId}-cN`) — fix CI `output: export`.
- Mobile bottom: bỏ Support; owner/lễ tân **Học phí** ở giữa → `/finance/collect`; giáo viên 4 tab (không Support).
- Thu học phí: lưới Tiền mặt / CK / QR / Nợ; QR demo + Chia sẻ / Gửi Zalo; dialog xác nhận + success kiểu POS.
- Ghi danh: bỏ thu ngay ở bước 4; sau xác nhận CTA **Thu học phí** → `/finance/collect?student=` (+ xem HV / ghi danh tiếp).
- **Tài chính** (align POS, domain học phí): hub `/finance` + collect / debts / revenue / ledger; KPI, date range, aging, chart tiền vào (semantic green); nav nhóm Tài chính; Bảo lưu → Ops; redirect `/fees` `/revenue` `/cong-no` `/doanh-thu`.
- Lịch: filter select dùng `inputClassInline` (không `w-full`) — hết full-bleed trên desktop.
- Dashboard / nav: **Dolphin AI** (+ icon Sparkles) thay “Việc cần xử lý” / AI vận hành.
- Seed **14c** (`nhay`): denser relationships — HV lớp sáng, assistant, class-overrides GV/phòng, installment≈sub active, attendance+GV, sub expired/history.
- Detail Overview: course hub + student/teacher drawer — tab Tổng quan đầu tiên stack toàn bộ data các tab còn lại.
- Attendance: thanh Đã điểm danh/Xong `fixed` sát đáy (trên bottom nav) — hết treo giữa list vì `sticky`.
- Vertical emoji (kiểu POS): 💃📘🎵🏊 trên thẻ chọn lĩnh vực trong `/login` (không gắn tên studio).
- Shell menu: chữ **14px**; inactive bỏ `slate-500` → `slate-700` (sidebar + bottom tab).
- Shell nav align POS: active bar trái + slate bg, `min-h-11`, group label bold, VI/EN pill, bottom tab gap/icon 20, FAB trắng; wordmark DOLPHIN CRM.
- Design language (align POS): stack Geist→Inter→Be Vietnam; body 14/400; utilities `.crm-page-title` / `.crm-section-title` / `.crm-kpi` / `.crm-lead` / `.crm-meta`; SoT `context/design-language.md`.
- Fix `/enroll`: chỗ trống dùng `course.capacity` + đếm HV theo `courseId` (trước đó luôn 0); confirm truyền `courseId`.
- Seed **14b** (`nhay`): HV test ghi danh `s-enroll-*` (chưa Sub) + khóa `k-test-begin|inter|adv` (`startOffset: 0`).
- Context: thêm `context/flows.md` — sync đầy đủ nghiệp vụ (enroll side-effect, gate Sub, thu phí, hold, lịch…) mirror code; cập nhật `domain` / `AGENTS` / product·scope·constraints.
- Course: list + hub hiện **HV hiện tại** và **HV tối đa** (`capacity`); fix hooks order trên `/classes/[id]`.
- Subscription: route `/subscriptions` (thay plans/gói buổi); `isSubscriptionValid` gate điểm danh (hạn + buổi còn + đúng course).
- Migrate seed **v14** / Dexie **v7**: Class = buổi (bỏ Session); Subscription + installments; courseTeachers/Rooms; slug EN (`/courses`…); hub `/courses/[id]` quan hệ clickable; redirect path VI.
- Domain SoT: `context/domain.md`.

## 2026-10-08

- Học viên: list production (click hàng → drawer, buổi còn đỏ/amber, hover Xem/Thu, empty CTA, bulk bar). Drawer denser: copy SĐT, Esc, progress điểm danh, Xin bảo lưu, timeline relative.
- Login: CTA Download App mở popup hướng dẫn thêm app vào màn hình chính (ảnh 5 bước).
- Bỏ select lọc chi nhánh trên tab (Thu học phí, Điểm danh, Học viên, Lịch, Tác vụ) — theo chi nhánh sidebar/menu.
- Phân quyền nav: giáo viên chỉ thấy tab liên quan (Tổng quan, Lịch, Học viên, Khóa, Lớp, Điểm danh, Tác vụ). Mobile đổi Đăng ký → Tác vụ. Chặn URL ngoài quyền.
- Login: layout kiểu card (logo giữa, label PIN, demo dạng hàng card, đổi lĩnh vực). Giữ màu brand lĩnh vực và nút bo 10px.
- Mobile: input/select/textarea cố định 16px (hết zoom iOS); `type=time` xếp dọc trên mobile và `min-w-0` chống tràn.
- Tác vụ: 5 stage Board — Todo, In progress, Verify, Feedback, Done. Remap nhóm việc seed. Seed `12`.
- Tác vụ: nhóm việc (parent/campaign) — lọc, badge, gán trong drawer, tạo nhóm mới. Seed `11`.
- Tác vụ: drawer có lịch sử comment và nút Gọi / Zalo tới người nhận. Seed `10`.
- Tác vụ: quản lý việc nhân sự kiểu Jira — List và Board, gán người, hạn, ưu tiên, kéo cột. Seed `9`.
- Chọn chi nhánh chỉ còn trong sidebar / menu drawer. Bỏ khỏi header.
- Form khóa/lớp trên mobile: giờ bắt đầu và kết thúc xếp dọc; input 16px để Safari không zoom khi focus.
- Menu đáy mobile: Tổng quan, Lịch, Điểm danh, Đăng ký, Support (Zalo founder). Bỏ hàng CTA trùng dưới menu. Máy tính: icon Support cố định góc dưới phải (headset + chat). CTA header giữ nguyên.
- Lịch mẫu thêm hai khóa sáng: 07:00–08:30 (thứ 2, thứ 4, thứ 7) và 08:00–09:30 (thứ 3, thứ 5, chủ nhật). Seed `8`.
- Khóa học có nút Xem: chi nhánh, giáo viên, phòng, thứ, giờ và danh sách buổi. Lớp học có nút Xem tới trang sĩ số.
- Quản lý khóa, lớp, phòng và giáo viên: tạo và sửa trên máy. Khóa mới sinh một lớp và 8 buổi. Giáo viên đăng nhập chỉ xem. Giáo viên mới không có PIN.
- Header: logo chỉ trong sidebar và menu mobile. Chi nhánh và VI/EN nằm trên header. Ba nút chính trên mobile nằm dưới menu đáy; trên máy tính vẫn ở header. Lựa chọn ngôn ngữ được nhớ trên máy.
- Logo Dolphin trên login, chọn lĩnh vực, sidebar và menu mobile. Favicon tab là icon Dolphin. Ảnh logo giữ màu gốc.
- Nhãn giao diện theo ngôn ngữ máy: tiếng Việt nếu `navigator.language` bắt đầu bằng `vi`, còn lại tiếng Anh. Tên học viên, khóa, chi nhánh trong JSON giữ nguyên. Không có nút đổi ngôn ngữ.
- Chọn lĩnh vực trước login: Edu Dance, Edu English, Edu Music, Edu Swim. Mỗi lĩnh vực một folder JSON.
- Mỗi lĩnh vực một màu: cam, xanh dương, tím, xanh nước. Nút chính và sidebar đang mở đi theo màu đó.
- Siết mật độ giao diện: nút cao 40px bo 10px, card bóng nhẹ, lịch và điểm danh rõ trạng thái hơn.
- Sidebar có lại logo Dolphin CRM và mục Tổng quan, phía trên Lịch.

## 2026-10-07

- Header và nút theo hệ POS: primary cam, secondary viền cam, ghost. Bỏ nút nền đen. Sidebar mục đang mở nền cam nhạt.

- Data mẫu dày hơn: 24 học viên, 20 lead, thêm phiếu thu, nợ, điểm danh, bảo lưu, tác vụ, đặt phòng. Seed `6`.
- Chăm sóc: pipeline kéo thả, lead lạnh, chuyển thành học viên. Thu học phí theo học viên, thu một phần và in phiếu.
- Bảo lưu: tab trạng thái, drawer duyệt, từ chối có lý do, kết thúc sớm. Học viên đã duyệt ra khỏi điểm danh.
- Ghi danh giữa khóa: wizard 4 bước, chỉ cộng buổi còn của khóa, giá theo tỷ lệ gói.
- Điểm danh tay: nút lớn, trừ buổi ngay, hoàn tác, khóa bảo lưu, tóm tắt cuối buổi.
- Lịch: lưới tuần 07:00–22:00, tháng, theo phòng / giáo viên / chi nhánh, kéo thả có chặn trùng.
- Học viên: bảng sắp xếp, lọc nợ / sắp hết buổi, thao tác hàng loạt, hồ sơ drawer 6 tab. Seed `5`.
- Deploy GitHub Pages: workflow `deploy-pages.yml`, static export khi `GITHUB_PAGES=true`, URL https://nchithanh.github.io/crm/.
- Tổng quan: KPI so kỳ, phễu bấm được, lớp hôm nay và việc theo mức khẩn.
- Dữ liệu mẫu đổi thành studio giả Edu Dance. Seed phiên bản `4`.
- Tổng quan: 6 KPI, biểu đồ doanh thu, phễu lead, lớp hôm nay và việc cần xử lý.
- Sidebar: Lịch, Quản lý, Tuyển sinh, Tài chính, Vận hành, AI vận hành. Seed `2` thêm khóa học, phòng, promotion, bảo lưu, đặt phòng.
- CI build: Node 24, `npm ci`, `npm run build` trên pull request.
- FE CRM local-first cho trung tâm dạy nhảy. JSON `data/nhay`, Dexie theo lĩnh vực.
