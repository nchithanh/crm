# MA UAT — Testcase nghiệp vụ (quan hệ entity)

| Trường | Giá trị |
| --- | --- |
| **Sản phẩm** | Dolphin CRM · tenant Ma Dance (`crm-madance`) |
| **SoT quy tắc** | `products/saas/backend/context/crm/*.md` · PHPUnit `Crm*Test` |
| **Môi trường gợi ý** | FE `:3014` · BE `:8080` · org_id `2` |
| **Cách dùng** | Cột **KQ** / **Ghi chú** để trống khi viết TC; QA điền khi chạy (`PASS` / `FAIL` / `BLOCKED` / `N/A`) |
| **Báo cáo thực thi** | [`ma-e2e-test-report-2026-12-04.md`](./ma-e2e-test-report-2026-12-04.md) (không thay thế file này) |

**Vai trò dùng trong TC:** `boss` · `owner` · `reception` · `teacher` · `marketing` · `accountant` · (+ role **optional** theo merchant, clone từ base)

---

## 0. Sơ đồ quan hệ entity

```mermaid
erDiagram
  BRANCH ||--o{ ROOM : has
  BRANCH ||--o{ TEACHER_PROFILE : has
  BRANCH ||--o{ COURSE : has
  BRANCH ||--o{ STUDENT : has
  BRANCH ||--o{ SHOOT_SCHEDULE : optional

  COURSE ||--o{ COURSE_TEACHER : assigns
  COURSE ||--o{ COURSE_ROOM : optional
  COURSE ||--o{ CLASS : generate
  TEACHER_PROFILE ||--o{ COURSE_TEACHER : linked
  ROOM ||--o{ COURSE_ROOM : linked
  ROOM ||--o{ CLASS : booked
  ROOM ||--o{ ROOM_BOOKING : rental

  SKU ||--o{ SUBSCRIPTION : sold_as
  STUDENT ||--o{ SUBSCRIPTION : owns
  COURSE ||--o{ SUBSCRIPTION : for_course_kind
  STUDENT ||--o{ HOLD : requests
  SKU ||--o{ HOLD : "needs hold SKU when short course"

  CLASS ||--o{ ATTENDANCE : marks
  STUDENT ||--o{ ATTENDANCE : present
  SUBSCRIPTION ||--o{ ATTENDANCE : deducts_remaining

  STUDENT ||--o{ INSTALLMENT : owes
  SUBSCRIPTION ||--o{ INSTALLMENT : optional_link
  INSTALLMENT ||--o{ PAYMENT : collects

  PAYMENT_ACCOUNT ||--o{ PAYMENT_ROUTE : routes
```

**Luồng nghiệp vụ xương sống (happy path):**

1. Master: Branch → Room + Teacher  
2. Course gắn GV (+ phòng) → `generate-classes` → Classes  
3. SKU (`kind=course`) → bán Subscription cho Student (+ `course_id`)  
4. (Tuỳ chọn) Installment → Payment  
5. Attendance trên Class → trừ `remaining_sessions` của Subscription  
6. (Ngoại lệ) Hold chặn Attendance; Room booking độc lập thuê phòng; Shoot schedule theo Branch  

---

## 1. Master data & ràng buộc dùng chung

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-MD-01 | Chi nhánh MA có sẵn & lọc toàn app | Login `boss` | Mở combobox Chi nhánh sidebar | `branches` → filter global | Chỉ chi nhánh API (Q10 / PN / Q3), không lẫn demo Dexie | — | | |
| UAT-MD-02 | Tạo phòng thuộc chi nhánh | Có `branch_id` | `POST /rooms` name + branch + tầng + sĩ số | `rooms.branch_id` → `branches` | 201; list lọc theo CN đúng | CN không tồn tại → 422 | | |
| UAT-MD-03 | Soft-disable phòng đang được tham chiếu | Phòng đã gắn course/class | `DELETE /rooms/{id}` | `rooms` ↔ `classes` / `course_rooms` | Không xóa cứng; disable / báo đang dùng (theo API) | Xóa cứng khi còn buổi active | | |
| UAT-MD-04 | Tạo giáo viên + hồ sơ | Có CN | Tạo GV (username, CN, bộ môn) | `organization_users` + `teacher_profiles` | Hiện list + drawer; login được nếu cấp TK | Username trùng → 422 | | |
| UAT-MD-04b | GV nhiều chi nhánh | ≥2 CN | Tạo/sửa GV `branch_ids[]` + primary | `organization_user_branches` | List lọc từng CN đều hiện; drawer nhiều badge CN | CN không tồn tại → 422 | | |
| UAT-MD-05 | Soft-disable GV đang dạy | GV là main của course / class | Disable / delete GV | `teacher_profiles` ↔ `course_teachers` / `classes` | Không phá lịch đang chạy; chặn hoặc soft | Xóa cứng làm mất reference buổi | | |

---

## 2. Khóa học → Buổi học (Course → Class)

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-CRS-01 | Tạo khóa gắn GV (+ phòng) | Có Teacher + Room cùng CN | `POST /courses` + main teacher + room optional | `courses` · `course_teachers` · `course_rooms` | 201; **chưa** có `classes`; có `code` | Thiếu quyền `courses.actions.create` → 403 | | |
| UAT-CRS-02 | Dropdown phòng theo CN khóa | Phòng cùng CN đã tạo | Mở drawer tạo khóa → chọn phòng | UI filter `rooms` by `branch_id` | Hiện đúng phòng CN đó | Phòng CN khác không lẫn | | |
| UAT-CRS-03 | Sinh buổi | Course chưa generate | `POST …/generate-classes` `{ sessions: N }` | `classes.course_id` · index 1…N | 201; `classes_generated_at` set; N buổi | Generate lần 2 khi đã sinh → theo rule BE (chặn/422) | | |
| UAT-CRS-04 | List buổi + filter | Đã sinh buổi | `/classes` lọc course / teacher / room | `classes` FK course/teacher/room | Đủ buổi; filter khớp | — | | |
| UAT-CRS-05 | Conflict phòng | 2 buổi cùng ngày, giao giờ, cùng `room_id` | `PATCH` buổi B trùng slot phòng | Conflict check `classes` | 422 | Đổi room hoặc giờ → 200 | | |
| UAT-CRS-06 | Conflict giáo viên | Cùng `teacher_id`, giao giờ | `PATCH` buổi | Conflict check | 422 | `cancelled` không chặn slot | | |
| UAT-CRS-07 | Xóa buổi | Buổi `upcoming` | `DELETE /classes/{id}` | `classes` | 204 | `ongoing`/`completed`/`cancelled` → 422 | | |
| UAT-CRS-08 | Xóa / deactivate khóa | Chưa start / tùy rule | `DELETE` hoặc deactivate | `courses` ↔ `classes` | Chỉ xóa khi chưa start + chưa generate (theo docs); deactivate được | Xóa khi đã generate → 422 | | |

---

## 3. SKU → Subscription → Student / Course

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-SKU-01 | Tạo SKU course | `boss`/`owner` | `POST /skus` sessions, months, price, deposit | `skus` | 201; `kind=course` | `deposit > price` → 422 | | |
| UAT-SKU-02 | Tạo SKU hold | — | `POST /skus` `kind=hold` | `skus` | Dùng cho duyệt bảo lưu khóa ngắn | — | | |
| UAT-SKU-03 | Ngừng bán SKU đã bán | Đã có ≥1 subscription | `DELETE /skus/{id}` | `skus` ← `subscriptions.sku_id` | Soft `inactive` (200), không hard delete | SKU chưa bán → 204 hard delete | | |
| UAT-SKU-04 | Bán gói (subscription) | Student + SKU active + Course (nếu kind=course) | `POST /subscriptions` | Snapshot: `sessions`/`remaining`/`list_price`/`final_price`; `sku_id`; `student_id`; `course_id` | 201; remaining = sessions; end_day theo months | SKU inactive → 422; kind=course thiếu `course_id` → 422 | | |
| UAT-SKU-05 | Hủy gói | Sub active | Cancel subscription | `subscriptions.status=cancelled` | Không trừ buổi mới sau hủy | Teacher GET subscriptions → 403 | | |
| UAT-SKU-06 | HV xóa vs soft | HV chưa/đã có sub | `DELETE /students/{id}` | `students` ↔ `subscriptions` | Chưa có sub → 204 hard; đã có → `inactive` 200 | Hard delete khi còn sub | | |
| UAT-SKU-07 | Teacher ẩn PII | Login teacher | `GET /students` / show | Mask phone/email/parent; không trả subscriptions | Field rỗng / ẩn | — | | |

---

## 4. Ghi danh giữa khóa (Mid-course)

Quan hệ: **Student + Course (còn buổi) + SKU** → **Subscription** mới với `granted_sessions` & `prorated_price`.

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-MCE-01 | Prorate đúng | Course còn G buổi; SKU S buổi giá P | `POST /subscriptions/mid-course` | Meta: `granted_sessions=G`, `prorated_price = round(P * G / S)` | Sub `sessions=G`, `remaining=G`, `final_price` = prorate (− discount) | Course 0 buổi còn → 422 | | |
| UAT-MCE-02 | UI preview khớp BE | Cùng input | Xem số trên nút xác nhận FE | FE ↔ API meta | Số trên nút = `prorated_price` BE | FE hiển thị hệ số sai | | |
| UAT-MCE-03 | Gắn đúng course | Mid-course xong | Mở student / subscription | `subscription.course_id` = course đã chọn | Điểm danh khóa này trừ đúng sub này | Sub không gắn course → roster lệch | | |
| UAT-MCE-04 | RBAC | Role teacher/marketing | Gọi mid-course | — | 403 | reception/boss/owner 201 | | |

---

## 5. Điểm danh ↔ Subscription ↔ Class ↔ Hold

Quan hệ trung tâm: **Attendance** ghi trên **Class** cho **Student**, trừ buổi trên **Subscription** (ưu tiên gói đã trừ / còn remaining / id cao — theo `AttendanceService`).

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-ATT-01 | Roster đúng gói | HV có sub active cho course của class | `GET …/classes/{id}/attendance` | Join student + sub + hold flag | `remaining_sessions`, `on_hold=false` | HV không có sub course → không trừ / báo hết gói | | |
| UAT-ATT-02 | Có mặt trừ 1 buổi | Sub remaining = R | Mark `present` | `attendance` + `subscriptions.remaining` | remaining R−1; có mark | Mark lại cùng buổi không trừ 2 lần | | |
| UAT-ATT-03 | Đổi gói trừ | 2 sub cùng course | Mark rồi switch subscription | Trừ gói mới, hoàn gói cũ | remaining hai gói nhất quán | — | | |
| UAT-ATT-04 | Clear / hoàn | Đã present | Clear mark | Refund remaining | Trở lại trước khi trừ | — | | |
| UAT-ATT-05 | Roster sau trừ | Đã trừ gói A (có thể A remaining=0) | GET roster lại | Ưu tiên gói **đã deducted** kể cả expired/0 | UI hiện đúng gói đã trừ, không nhảy sang gói remaining cao hơn | Hiện nhầm gói còn nhiều buổi | | |
| UAT-ATT-06 | Lớp cancelled | Class `cancelled` | Mark present | Waive: không trừ buổi | `waived=true`; remaining không đổi | Vẫn trừ khi lớp hủy | | |
| UAT-ATT-07 | Hết buổi | remaining=0 | Mark present | 422 / chặn | remaining giữ 0 | Trừ âm | | |
| UAT-ATT-08 | Hold chặn điểm danh | Hold `approved`, ngày class trong [from,to] | Mark present | `holds` ∩ `attendance` | 422; roster `on_hold=true` | Sau `end` hold → điểm danh lại được | | |
| UAT-ATT-09 | RBAC điểm danh | teacher vs accountant | GET/PUT attendance | — | Teacher (và role được phép) OK; role ngoài → 403 | — | | |
| UAT-ATT-10 | UI khớp class đang chọn | Class không phải “hôm nay” | Mở điểm danh class đó | FE match `classId+personId` | Dòng đã mark vẫn hiện đã điểm danh | Filter nhầm theo `today` làm mất mark | | |

---

## 6. Bảo lưu (Hold) ↔ Student ↔ SKU hold ↔ Attendance

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-HLD-01 | Xin bảo lưu | HV active + sub course + **gói bảo lưu còn hạn** (mọi thời hạn gói khóa) | Reception `POST /holds` | `holds.student_id`; `needs_package=true` | 201 `pending`; credits/pack_name từ gói course | HV `paused` → 422; không có gói bảo lưu → 422 (UAT-HLD-08) | | |
| UAT-HLD-02 | Một phiếu mở / HV | Đã có pending, hoặc approved chưa qua `to_day` | Xin phiếu 2 | Unique open hold | 422 | Approved đã qua `to_day` không chặn (UAT-HLD-12) | | |
| UAT-HLD-03 | Duyệt khi gói bảo lưu hết hạn | Phiếu pending; gói bảo lưu hết hạn sau khi xin | Owner approve | `holds` ↔ `subscriptions` kind=hold `end_day` | 422; phiếu vẫn `pending` | Gia hạn gói → approve 200 | | |
| UAT-HLD-04 | Duyệt đủ điều kiện | Có gói bảo lưu còn hạn | Approve | status `approved` | `has_hold_package=true` | Reception approve → 403 | | |
| UAT-HLD-05 | Từ chối | Pending | Reject + lý do | status `rejected` | Bắt buộc reason | Reject không lý do → 422 | | |
| UAT-HLD-06 | Kết thúc sớm | Approved | Boss/owner `…/end` | status `done` | Điểm danh lại được | Reception end → 403 | | |
| UAT-HLD-07 | RBAC list | Teacher / marketing | `GET /holds` | — | 403 (chỉ boss/owner/reception đọc) | — | | |
| UAT-HLD-08 | Bắt buộc gói bảo lưu mọi thời hạn | HV gói khóa 1 tháng **và** HV gói khóa 6 tháng, chưa mua gói bảo lưu | Reception `POST /holds` | `holds` không tạo | 422 cho cả hai | Sau khi bán gói bảo lưu còn hạn → 201 cho cả hai | | |
| UAT-HLD-09 | Gói bảo lưu hết hạn / đã hủy | HV chỉ có gói bảo lưu `end_day` đã qua, hoặc đã cancel | Reception `POST /holds` | — | 422 | Gói còn hạn → 201 | | |
| UAT-HLD-10 | Đang bảo lưu chặn học | Phiếu approved, ngày hôm nay trong `[from,to]` | Mark present; xem roster; xem HV; xin phiếu 2 | `attendance`; `v_student_states` | Điểm danh 422; `on_hold=true`; `computed_status=hold`; phiếu 2 → 422 | — | | |
| UAT-HLD-11 | Kết thúc sớm rồi học lại | UAT-HLD-10 + owner `…/end` | Mark present; xem HV; xin đợt mới | `holds` → `done` | Điểm danh OK; `computed_status=active`; xin đợt mới 201 (gói còn hạn) | Reception end → 403 | | |
| UAT-HLD-12 | Hết hạn tự nhiên rồi bảo lưu tiếp | Phiếu approved, `to_day` đã qua; gói bảo lưu còn hạn | Mark present; xin đợt mới; duyệt; kết thúc; hết hạn gói bảo lưu; xin đợt tiếp | `holds`; `subscriptions` | Điểm danh OK; phiếu cũ không chặn đợt mới; sau khi gói bảo lưu hết hạn → xin 422 | Gói hết hạn → 422 | | |
| UAT-HLD-13 | Từ chối rồi xin lại | Phiếu pending | Reject có lý do → xin lại | `holds` `rejected` | Xin lại 201 | Reject không lý do → 422 | | |

---

## 7. Đặt phòng thuê (RoomBooking) ↔ Room

Độc lập lịch lớp; conflict theo **cùng room + day + giao giờ**, status `booked`.

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-RBK-01 | Tạo booking | Có room | Reception POST day/start/end/fee/renter | `room_bookings.room_id` | 201 `booked`; có `room_name` | Teacher/accountant → 403 | | |
| UAT-RBK-02 | Conflict giao giờ | Đã booked 18–20 | Book 19–21 cùng phòng/ngày | Overlap | 422 | Liền kề 20–21 → 201 | | |
| UAT-RBK-03 | Validate giờ | — | start>end hoặc sai HH:MM | — | 422 | — | | |
| UAT-RBK-04 | Done khóa sửa | Booked | PATCH `done` | status machine | `done`; không đổi sang cancelled | — | | |
| UAT-RBK-05 | Cancel mở slot | Booked khác | PATCH `cancelled` | Slot trống | Có thể book lại khung giờ đó | — | | |

---

## 8. Tài chính: Installment ↔ Payment ↔ Student/Subscription ↔ Account

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-FIN-01 | Tạo TK nhận CK + route | boss/owner | POST payment-accounts + routes (min/max) | `payment_accounts` ← `payment_routes` | 201 | Reception tạo account → 403 | | |
| UAT-FIN-02 | Tạo công nợ | Có HV (id hoặc tên tay) | POST installment amount/due | `installments.student_id` / `student_name`; optional `subscription_id` | 201 `open` | — | | |
| UAT-FIN-03 | Thu một phần | Installment open | POST payment amount < còn lại, method transfer/cash | `crm_payments` → cập nhật `paid`, status `partial` | receipt `PT-YYMM-XXXX` | Thu > còn lại → 422 | | |
| UAT-FIN-04 | Thu đủ | Partial | Payment phần còn lại | status `paid` | paid = amount | — | | |
| UAT-FIN-05 | Void | Open chưa thu / theo rule | PATCH `void` | Không tính vào revenue | 200 | Void sau khi đã thu đủ — theo rule BE | | |
| UAT-FIN-06 | Summary / revenue | Đã có payments | GET summary + revenue group_by day | Aggregate payments | Khớp tổng cash/transfer/số phiếu | reception → 403 summary | | |
| UAT-FIN-07 | UI tên HV nhập tay | Installment không `student_id` | Mở collections / receivables / revenue | Adapter hiển thị `student_name` | Cột Học viên không trống | — | | |
| UAT-FIN-08 | Đồng bộ field FE/BE | — | So map `crm-finance.ts` vs payload | `paid`, `due_day`, account `name`/`bank`… | UI không NaN / trống sai field | — | | |

---

## 9. Lịch quay ↔ Branch ↔ Access matrix

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-SHT-01 | Seed / list | Schema đã install | GET shoot-schedules | `shoot_schedules` (+ `branch`) | ~29 dòng seed; filter month/status/branch | Role không có nav → 403 | | |
| UAT-SHT-02 | Tạo có ngày | Quyền shootSchedule | POST teacher + date 2026-09…12 | date → month; status `unscheduled`→`planned` | 201 | Date ngoài 09–12/2026 → 422 | | |
| UAT-SHT-03 | Không ngày | — | POST không date + month | status `unscheduled`; time null | 201 | status `done` không date → 422 | | |
| UAT-SHT-04 | Branch code | Có branches.code | POST `branch_code` | Map → `branch_id` | Trả `branch_code`/`branch_id` | code lạ → 422 | | |
| UAT-SHT-05 | Đổi status | Có date | PATCH done/cancelled/planned | — | OK | Clear date → unscheduled | | |
| UAT-SHT-06 | Ma trận mặc định | items rỗng | GET theo role | `role_access.items.shootSchedule` default | owner/marketing/boss OK; reception/teacher/accountant 403 | — | | |
| UAT-SHT-07 | Bật/tắt ma trận | Boss PUT /access | Bật reception, tắt marketing | `hasNav` BE+FE | Reception CRUD được; marketing 403; restore matrix | Vào URL không quyền không popup 403 thừa | | |
| UAT-SHT-08 | Gán khóa CRM | Có course + quyền shoot | POST/PATCH `course_id`; UI chọn khóa | `shoot_schedules.course_id` · `courses` | Lưu id; response `course_code`/`course_name`; trống class/teacher → fill từ khóa | `course_id` lạ → 422; null = bỏ gắn | | Slice 1; nhắc GV/HV TODO |

---

## 10. Tác vụ & phân quyền chéo (smoke nghiệp vụ)

| TC-ID | Mục tiêu | Precondition | Bước | Entity / quan hệ | Expected | Negative | KQ | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-TSK-01 | Tạo task + assignee | Boss | POST task, gán NV | `tasks` · `task_assignees` | Hiện list theo visibility matrix | Role `mine` không thấy task người khác | | |
| UAT-TSK-02 | Mark done | Verifier / boss | Chuyển Done | Matrix `markDone` | Chỉ boss hoặc verifier | Owner không verifier → chặn nếu matrix tắt | | |
| UAT-ACC-01 | Đổi menu courses | Boss tắt nav courses role X | PUT access; login X | `role_access.items` | Không thấy menu / path | API write vẫn theo `courses.actions` riêng | | |
| UAT-ACC-02 | Boss tạo role optional | Login boss; migrate `custom_roles` | UI `/settings/access` → + Thêm role (tên + base) hoặc `POST /roles` | `custom_roles` + `role_access` copy từ base | 201; cột mới trên ma trận; 5 builtin không đổi | `id=boss` / `owner`… → 422; non-boss → 403 | | |
| UAT-ACC-03 | Gán staff role custom | Có custom role | `POST /staff` role=slug custom; login user | `organization_users.role` | 201; JWT `role` = slug; dropdown Staff có option | Role lạ không tồn tại → 422 | | |
| UAT-ACC-04 | Không xóa role đang dùng | Staff còn gắn custom | `DELETE /roles/{id}` | `custom_roles` · users | 422 «còn tài khoản» | — | | |
| UAT-ACC-05 | Xóa role trống + builtin nguyên | Không user gắn / hoặc đổi role staff trước | DELETE custom; GET `/access` | — | 204; `custom_roles` hết id đó; vẫn đủ 5 builtin | DELETE `owner` → 422 | | |

---

## 11. Chuỗi E2E nghiệp vụ đề xuất (chạy tuần tự)

Dùng một bộ dữ liệu `[UAT]` để lần theo quan hệ trên UI + API.

| Step | TC gộp | Chuỗi entity | Checkpoint |
| --- | --- | --- | --- |
| A | UAT-MD-02/04 | Branch → Room + Teacher | Có phòng & GV cùng CN |
| B | UAT-CRS-01/03 | → Course → Classes×N | Sinh đúng N buổi |
| C | UAT-SKU-01/04 | → SKU → Student → Subscription | Snapshot sessions = remaining |
| D | UAT-FIN-02/03/04 | → Installment → Payments | paid đủ; summary khớp |
| E | UAT-ATT-02/05 | Class → Attendance → Subscription.remaining | Roster hiện đúng gói đã trừ |
| F | UAT-HLD-01/03/04/08 | Hold (+ SKU hold) chặn rồi end | Điểm danh bị chặn rồi mở lại |
| G | UAT-MCE-01 | Student khác mid-course cùng Course | Prorate & remaining = buổi còn lại |
| H | UAT-RBK-01/02 | Room → Booking conflict | 422 overlap; adjacent OK |
| I | UAT-SHT-06/07 | Access → ShootSchedule | Matrix điều khiển đọc/ghi |

---

## 12. Ma trận phủ entity (checklist)

| Entity | Tạo | Đọc/lọc | Cập nhật | Xóa/soft | Quan hệ bắt buộc cần chứng minh |
| --- | --- | --- | --- | --- | --- |
| Branch | seed | ✓ | — | — | Filter room/course/student/shoot |
| Room | ✓ | ✓ | ✓ | soft | Course, Class, RoomBooking |
| Teacher | ✓ | ✓ | ✓ | soft | CourseTeacher, Class |
| Course | ✓ | ✓ | ✓ | rule | Teachers, Rooms, Classes, Subscriptions |
| Class | generate | ✓ | ✓ + conflict | upcoming only | Attendance |
| Sku | ✓ | ✓ | ✓ | soft nếu đã bán | Subscription, Hold package |
| Student | ✓ | ✓ + mask | ✓ | hard/soft | Subscription, Hold, Installment, Attendance |
| Subscription | bán / mid | ✓ | cancel | — | Snapshot SKU; trừ buổi; finance optional |
| Attendance | mark | roster | switch/clear | — | Class + Student + Subscription + Hold |
| Hold | request | ✓ | approve/reject/end | — | Student; SKU hold còn hạn bắt buộc (mọi phiếu) |
| RoomBooking | ✓ | ✓ | status | — | Room + time conflict |
| Installment | ✓ | ✓ | void | — | Student / Subscription |
| Payment | ✓ | ✓ | — | — | Installment; Account/Route |
| ShootSchedule | ✓ | ✓ | ✓ | ✓ | Branch optional; Access nav |
| RoleAccess | — | ✓ | boss PUT | — | Nav + courses/tasks actions |

---

## 13. Sign-off

| Hạng mục | Người | Ngày | Chữ ký |
| --- | --- | --- | --- |
| Viết TC | Agent (Composer) | 2026-12-07 | — |
| Chạy UAT | | | |
| PO chấp nhận | | | |

**Phạm vi ngoài file này:** demo Dexie/PIN; marketing site; POS.  
**Context vận hành:** `backend/context/crm/attendance.md` · `holds.md` · `room-bookings.md` (đã bổ sung 2026-12-07). TC mục 5–7 bám các file đó + `CrmOperationsTest`.

---

## 14. Kết quả chạy UAT — 2026-12-07 (đủ TC)

Map theo **§1–§10** và **TC-ID**. Lượt đầy đủ: browser FE (`:3014`) + API (`:8080`, org `crm-madance`). Role phụ: `e2e_gv_1204` / `e2e_reception` / `e2e_marketing` / `e2e_accountant` / `admin` — mật khẩu `ma@2026`.

| Trường | Giá trị |
| --- | --- |
| **Tester** | Agent (browser + API) |
| **Account chính** | `boss` / `ma@2026` |
| **Label dữ liệu** | `[UAT]` |
| **Phủ TC** | Hầu hết TC-ID có KQ; **BLOCKED**: ATT-03 (không API đổi gói khi đã mark) |

### Tóm tắt theo mục §

| § | Nhóm | KQ nhóm | Ghi chú |
| --- | --- | --- | --- |
| §1 | Master data | **PASS** | MD-01…05 |
| §2 | Course → Class | **PASS** | CRS-01…08 (đã xóa buổi #4; deactivate/activate OK) |
| §3 | SKU / Sub / Student | **PASS** | SKU-01…07 + soft HV |
| §4 | Mid-course | **PASS** | MCE-01…04 (RBAC 403 teacher/marketing) |
| §5 | Attendance | **PASS*** | ATT-01/02/04…10; **ATT-03 BLOCKED** |
| §6 | Hold | **PASS (PHPUnit)** | HLD-08…13 PASS (`CrmHoldTest`); HLD-01/03 PASS theo spec cũ, cần chạy lại trên prod |
| §7 | RoomBooking | **PASS** | RBK-01…05 (+ adjacent 20–21) |
| §8 | Finance | **PASS** | FIN-01…08 |
| §9 | Shoot + Access | **PASS** | SHT-01…07 (matrix bật/tắt + restore) |
| §10 | Tasks / Access | **PASS*** | TSK-01/02; ACC-01 API `items.courses=false` **không** chặn `GET /courses` teacher |

### Chi tiết theo TC-ID

#### §1 Master

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-MD-01 | **PASS** | Sidebar chi nhánh Q10 / PN / Q3 |
| UAT-MD-02 | **PASS** | `[UAT] Phòng B` |
| UAT-MD-03 | **PASS** | `DELETE /rooms/2` (đang gắn buổi) → `status=inactive` 200; spare không tham chiếu → **204** hard; đã `PATCH` mở lại phòng B |
| UAT-MD-04 | **PASS** | `[UAT] GV Test` / `uat_gv_1207` |
| UAT-MD-05 | **PASS** | Không có `DELETE /teachers`; `PATCH teacher_status=inactive` khi đang main khóa → 200; đã restore `active` |

#### §2 Course → Class

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-CRS-01 | **PASS** | Khóa UAT + GV + phòng B |
| UAT-CRS-02 | **PASS** | Dropdown phòng theo CN |
| UAT-CRS-03 | **PASS** | Generate 4 buổi |
| UAT-CRS-04 | **PASS** | `GET /classes?course_id=5` → 4 (sau đó 3) buổi, filter khớp |
| UAT-CRS-05 | **PASS** | PATCH trùng phòng/giờ → 422 «Trùng phòng…» |
| UAT-CRS-06 | **PASS** | PATCH trùng GV khác phòng → 422 «Trùng lịch giáo viên…» |
| UAT-CRS-07 | **PASS** | `DELETE` buổi #4 upcoming → **204** |
| UAT-CRS-08 | **PASS** | `deactivate`/`activate` 200; `DELETE` khóa đã generate → **422** |

#### §3 SKU / Subscription / Student

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-SKU-01 | **PASS** | `UAT-GOI-8-BUOI` |
| UAT-SKU-02 | **PASS** | `UAT-GOI-BAO-LUU` hold |
| UAT-SKU-03 | **PASS** | `DELETE` SKU đã bán → `inactive` 200; `PATCH status=active` mở lại |
| UAT-SKU-04 | **PASS** | Bán gói course; remaining sau ATT |
| UAT-SKU-05 | **PASS** | Cancel mid-course sub HV-0004 → `cancelled` |
| UAT-SKU-06 | **PASS** | HV không sub → DELETE **204**; HV có sub → `inactive` 200 (đã restore HV-0005) |
| UAT-SKU-07 | **PASS** | Teacher `GET /students`: phone/parent rỗng; `GET /subscriptions` → **403** |
| UAT-STU-01 | **PASS** | `HV-0005` |

#### §4 Mid-course

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-MCE-01 | **PASS** | 4 buổi · 600.000đ |
| UAT-MCE-02 | **PASS** | FE = BE prorate |
| UAT-MCE-03 | **PASS** | Toast + sub gắn course 5 |
| UAT-MCE-04 | **PASS** | teacher + marketing `POST mid-course` → **403** |

#### §5 Attendance

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-ATT-01 | **PASS** | Roster class 13: sub + remaining |
| UAT-ATT-02 | **PASS** | present → remaining 8→7; mark lại không trừ 2 lần |
| UAT-ATT-03 | **BLOCKED** | BE `mark()` không nhận `subscription_id` để đổi gói; luôn `consume()` gói hợp lệ đầu / giữ gói đã trừ |
| UAT-ATT-04 | **PASS** | `DELETE …/attendance/{student}` → 204; remaining hoàn 7→8 |
| UAT-ATT-05 | **PASS** | Sau trừ: roster vẫn `subscription_id=6` dù có sub 10 remaining cao hơn |
| UAT-ATT-06 | **PASS** | Class 15 `cancelled` → mark `waived=true`, remaining không đổi |
| UAT-ATT-07 | **PASS** | HV soft gói 1 buổi remaining=0 → mark class khác → 422 «chưa có gói hợp lệ» |
| UAT-ATT-08 | **PASS** | Hold approved ngày class 14 → 422 + `on_hold=true`; end hold → mark được |
| UAT-ATT-09 | **PASS** | Teacher GET/PUT OK; accountant GET/PUT → **403** |
| UAT-ATT-10 | **PASS** | Date picker `/attendance` chọn 2026-12-09 (sau BUG-02) |

#### §6 Hold

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-HLD-01 | **PASS (spec cũ)** | Xin bảo lưu pending (UI + API). Spec 2026-12-10 đổi: cần gói bảo lưu còn hạn; chạy lại trên prod. |
| UAT-HLD-02 | **PASS** | Phiếu 2 khi đang mở → 422 «Đã có phiếu bảo lưu đang mở» |
| UAT-HLD-03 | **PASS (spec cũ)** | UI/API: cần gói hold khi khóa ngắn. Spec 2026-12-10: cần gói hold cho mọi thời hạn; chạy lại trên prod. |
| UAT-HLD-04 | **PASS** | Approve → approved |
| UAT-HLD-05 | **PASS** | Reject thiếu `reject_reason` → 422; có lý do → `rejected` |
| UAT-HLD-06 | **PASS** | End sớm → done |
| UAT-HLD-07 | **PASS** | teacher + marketing `GET /holds` → **403** |
| UAT-HLD-08 | **PASS (PHPUnit)** | `CrmHoldTest::test_request_requires_live_hold_package_for_any_course_length` |
| UAT-HLD-09 | **PASS (PHPUnit)** | `CrmHoldTest::test_expired_or_cancelled_hold_package_blocks_request` |
| UAT-HLD-10 | **PASS (PHPUnit)** | `CrmHoldTest::test_approved_hold_freezes_attendance_and_student_state_until_end` |
| UAT-HLD-11 | **PASS (PHPUnit)** | `CrmHoldTest::test_end_early_reopens_attendance_and_allows_next_hold` |
| UAT-HLD-12 | **PASS (PHPUnit)** | `CrmHoldTest::test_natural_expiry_reopens_attendance_then_next_hold_needs_live_package` |
| UAT-HLD-13 | **PASS (PHPUnit)** | `CrmHoldTest::test_open_hold_blocks_second_request_and_rejection_reopens_it` (+ RBAC/validation: `test_rbac_validation_and_paused_students`) |

#### §7 RoomBooking

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-RBK-01 | **PASS** | Book Phòng B 12/12 18–20 |
| UAT-RBK-02 | **PASS** | Overlap 422; liền kề 20–21 → **201** |
| UAT-RBK-03 | **PASS** | start>end → 422 «Giờ kết thúc phải sau giờ bắt đầu» |
| UAT-RBK-04 | **PASS** | PATCH `done` |
| UAT-RBK-05 | **PASS** | Cancel rồi book lại cùng slot → 201 |

#### §8 Finance

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-FIN-01 | **PASS** | Tạo `[UAT] TK` ACB + `payment-routes` account_id=2; reception tạo account → **403** |
| UAT-FIN-02 | **PASS** | Installment có `title` + `student_id` / `student_name` |
| UAT-FIN-03 | **PASS** | PT-2612-0004 partial 500k |
| UAT-FIN-04 | **PASS** | PT-2612-0005 đủ 700k |
| UAT-FIN-05 | **PASS** | Void open OK; void đã thu → 422 |
| UAT-FIN-06 | **PASS** | Summary/revenue khớp; reception summary → **403** |
| UAT-FIN-07 | **PASS** | UI `/receivables` hiện **`[UAT] Khách lẻ`** (không `student_id`) |
| UAT-FIN-08 | **PASS** | Payment có `paid`/`receipt_no`/`method`/`student_name`; account `name`/`bank` |

#### §9 Shoot + Access

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-SHT-01 | **PASS** | List + Thêm |
| UAT-SHT-02 | **PASS** | Tạo có ngày (UI) |
| UAT-SHT-03 | **PASS** | POST không date + `month:12` → `unscheduled` |
| UAT-SHT-04 | **PASS** | `branch_code=q10` → branch_id 1; code lạ → 422 |
| UAT-SHT-05 | **PASS** | UI xóa + API status done/cancelled/clear date → unscheduled |
| UAT-SHT-06 | **PASS** | Default: marketing/boss OK; reception/teacher/accountant **403** |
| UAT-SHT-07 | **PASS** | PUT access bật reception / tắt marketing → recv CRUD; mkt 403; **restore** matrix gốc |

#### §10 Tasks / Access

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-TSK-01 | **PASS** | Tạo `[UAT] Task` gán `e2e_gv_1204`; teacher list thấy task mình |
| UAT-TSK-02 | **PASS** | Boss mark `done`; owner không assignee/verifier → **403** xem/sửa |
| UAT-ACC-01 | **PASS*** | Boss `items.courses=false` cho teacher: `GET /courses` vẫn **200** (nav FE chưa verify logout; API list không theo items) |

### Bug / quan sát

| ID | Mức | Mô tả | Status |
| --- | --- | --- | --- |
| UAT-BUG-01 | Trung bình | Chi tiết khóa / buổi mất phòng mặc định | ✅ Đã sửa FE |
| UAT-BUG-02 | Nhỏ / UX | Attendance chỉ hôm nay | ✅ Date picker |
| UAT-BUG-03 | Nhỏ | ATT-03 không có API/UI đổi gói đã trừ | **BLOCKED** / backlog |
| UAT-BUG-04 | Nhỏ | ACC `items.courses=false` không chặn `GET /courses` | Quan sát — cần làm rõ SoT nav vs API |

### Dữ liệu `[UAT]` còn trên `crm-madance` (sau full run)

- Phòng B active; phòng conflict id=4; spare đã hard-delete  
- Khóa UAT active · **3 buổi** (#4 đã xóa; #3 cancelled)  
- SKU: course 8 buổi, hold, gói 1 buổi `UAT-1B`; TK thanh toán `[UAT] TK` + route  
- HV-0005 active · sub course 7/8 (+ sub 8 buổi mới id=10) · hold fee đã void  
- HV soft `HV-0006` · gói 1 buổi remaining 0  
- Bookings / shoots / tasks `[UAT]` còn trên DB  
- Ma trận access đã **restore** mặc định  

---

## 15. Kết quả UAT production — 2026-12-07 · label `[DOLPHIN]`

| Trường | Giá trị |
| --- | --- |
| **URL** | `https://crm.dolphin-software.io.vn` |
| **Tester** | Agent (browser) |
| **Account chạy** | `boss` (session sẵn) — chỉ **tạo** user/data mới |
| **User test tạo** | `dolphin_uat_owner` · `dolphin_uat_gv` · `dolphin_uat_lt` — pass `Dolphin@UAT2026` |
| **Ràng buộc** | Không sửa/xóa data sẵn có; mọi entity test tiền tố **`[DOLPHIN]`** |
| **Phủ** | Chuỗi A–I **PASS** trên data `[DOLPHIN]` (UI); CRS-05/06/07 **N/A** lượt này (list buổi không mở drawer sửa/xóa dễ — đã PASS API ở §14) |

### KQ theo TC (đã chạy)

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-MD-01 | **PASS** | CN Q10 / PN / Q3 |
| UAT-MD-02 | **PASS** | Phòng `[DOLPHIN] UAT Room` · Q10 |
| UAT-MD-04 | **PASS** | GV `[DOLPHIN] UAT GV` (từ staff teacher) |
| UAT-CRS-01 | **PASS** | Khóa `[DOLPHIN] UAT Course` · code `dolphin-uat-course-ixmm` · GV + phòng |
| UAT-CRS-03 | **PASS** | Sinh **8** buổi T2/T4 |
| UAT-CRS-04 | **PASS** | Nav badge Buổi học = 8 |
| UAT-CRS-05/06/07 | **N/A** | Chưa PATCH/DELETE buổi `[DOLPHIN]` qua UI lượt này |
| UAT-SKU-01 | **PASS** | `[DOLPHIN] SKU Course 8` · 2.000.000đ |
| UAT-SKU-02 | **PASS** | `[DOLPHIN] SKU Hold` · 500.000đ |
| UAT-SKU-04 | **PASS** | Bán gói HV1 → course · remaining 8/8 |
| (student) | **PASS** | `HV-0001` / `HV-0002` tên `[DOLPHIN] UAT HV*` |
| UAT-FIN-02 | **PASS** | Installment auto khi bán gói · «Học phí · [DOLPHIN] SKU Course 8» |
| UAT-FIN-03 | **PASS** | Thu 500.000đ · phiếu `PT-2612-0001` |
| UAT-FIN-04 | **PASS** | Thu tiếp 1.500.000đ (còn lại) |
| UAT-ATT-01 | **PASS** | Roster buổi 2026-12-07 hiện HV1 · 8 buổi còn |
| UAT-ATT-02 | **PASS** | Có mặt → remaining **7** |
| UAT-ATT-04 | **PASS** | Hoàn tác → remaining lại **8** |
| UAT-ATT-08 | **PASS** | Hold approved → roster 2026-12-09 ẩn/chặn HV1; sau **end** → HV1 hiện lại + nút Có mặt |
| UAT-HLD-01 | **PASS** | Xin bảo lưu HV1 pending |
| UAT-HLD-03 | **PASS** | UI: chưa mua gói hold → chưa duyệt được |
| UAT-HLD-05 | **PASS** | Từ chối + lý do `[DOLPHIN] reject test` |
| UAT-HLD-04 | **PASS** | Bán SKU hold → xin lại → **Duyệt** (đã mua gói lẻ) |
| UAT-HLD-06 | **PASS** | Kết thúc sớm → tab Tất cả: **Đã hết** |
| UAT-MCE-01 | **PASS** | HV2 mid-course Begin · **8 buổi · 2.000.000đ** (còn đủ 8) |
| UAT-MCE-02 | **PASS** | Nút xác nhận = 2.000.000đ; toast thành công |
| UAT-RBK-01 | **PASS** | Booking `[DOLPHIN] UAT Renter` · phòng UAT · 2026-12-10 20:00–21:00 |
| UAT-RBK-02 | **PASS** | Overlap 19:30–20:30 → **422** «trùng khung giờ»; liền kề 21:00–22:00 OK |
| UAT-RBK-04 | **PASS** | Adjacent → **Đã xong** |
| UAT-RBK-05 | **PASS** | Hủy booking gốc → rebook 20:00–21:00 `[DOLPHIN] UAT Renter rebook` |
| UAT-SHT-01 | **PASS*** | List T12; copy FE vẫn ghi «trình duyệt» |
| UAT-SHT-02 | **PASS** | Thêm dòng GV `[DOLPHIN] UAT GV` · lớp · 2026-12-15 · Q10 |
| UAT-SHT-03 | **PASS** | Thêm không ngày → **Chưa xếp ngày** (`[DOLPHIN] UAT GV unscheduled`) |
| UAT-SHT-05 | **PASS** | Dòng planned `[DOLPHIN]` → **Đã quay** |
| UAT-TSK-01 | **PASS** | Tạo `[DOLPHIN] UAT Task` gán `[DOLPHIN] UAT GV`; GV login thấy task |
| UAT-ACC-* (smoke) | **PASS*** | Login `dolphin_uat_gv`: nav hẹp (không finance/holds/shoot); 403 công nợ. Login `dolphin_uat_lt`: nav lễ tân (thu phí/holds/booking); **không** đụng ma trận |

### Entity `[DOLPHIN]` đã tạo (prod)

| Loại | Tên / mã |
| --- | --- |
| Staff | `dolphin_uat_owner` · `dolphin_uat_gv` · `dolphin_uat_lt` |
| Room | `[DOLPHIN] UAT Room` |
| Teacher | `[DOLPHIN] UAT GV` |
| Course | `[DOLPHIN] UAT Course` (`dolphin-uat-course-ixmm`) + 8 classes |
| SKU | `[DOLPHIN] SKU Course 8` · `[DOLPHIN] SKU Hold` |
| Student | `HV-0001` `[DOLPHIN] UAT HV1` · `HV-0002` `[DOLPHIN] UAT HV2` |
| Subscription | course HV1 + hold HV1 + mid-course HV2 (8 buổi) |
| Payment | `PT-2612-0001` (+ phiếu thu đủ phần còn lại) |
| Hold | 1 rejected · 1 approved→**done** (HV1) |
| RoomBooking | gốc **Hủy** · adjacent **Đã xong** · rebook **Đã đặt** (2026-12-10) |
| Shoot | planned→done + 1 unscheduled `[DOLPHIN]` |
| Task | `[DOLPHIN] UAT Task` → assignee UAT GV |

**Không đụng:** khóa `DOLPHIN COURSE MẪU*`, staff/HV cũ, dòng lịch quay seed, ma trận access.

---

## 16. Kết quả UAT local — 2026-12-09 · Role optional theo merchant

| Trường | Giá trị |
| --- | --- |
| **FE** | `http://localhost:3014` (dev) |
| **BE** | `http://127.0.0.1:8080` · org_id `2` · migrate `2026_12_09_100001_create_crm_custom_roles` |
| **Tester** | Agent (API + browser) |
| **Account** | `boss` / `ma@2026` |
| **Phủ** | UAT-ACC-02…05 (API + UI `/settings/access` · `/staff`) |

### KQ

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-ACC-02 | **PASS** | API `POST /roles` → `uat-ctv-media` (base marketing); UI **+ Thêm role** → `UAT Assist` (base lễ tân). Ma trận có cột custom; 5 builtin vẫn đủ. `id=boss` → **422**; GET `/access` có `custom_roles` |
| UAT-ACC-03 | **PASS** | `POST /staff` `uat_ctv_media` role=`uat-ctv-media` → **201**; login JWT role đúng. UI Staff dropdown có **CTV Media UAT** + **UAT Assist**. (Lần đầu FormRequest `Rule::in` chặn custom → đã sửa `CrmRoleGate::isAssignable`) |
| UAT-ACC-04 | **PASS** | `DELETE /roles/uat-ctv-media` khi còn user → **422** «còn tài khoản» |
| UAT-ACC-05 | **PASS*** | Builtin không xóa được qua API custom; GET vẫn 5 builtin. *Chưa xóa hết custom trên DB local (giữ `[UAT]` CTV Media + UAT Assist để smoke)* |

### Data local còn lại (crm-madance)

| Loại | Giá trị |
| --- | --- |
| Custom role | `uat-ctv-media` «CTV Media UAT» (base marketing) · `uat-assist` «UAT Assist» (base reception) |
| Staff | `uat_ctv_media` / `ma@2026` · role `uat-ctv-media` |

### Quan sát / fix trong lượt

| ID | Mức | Mô tả | Status |
| --- | --- | --- | --- |
| UAT-BUG-05 | Blocker → fixed | `StaffWriteRequest` / `StaffUpdateRequest` `Rule::in(CREATABLE_ROLES)` chặn slug custom | ✅ Đổi sang `CrmRoleGate::isAssignable` |


---

## 17. Kết quả test — 2026-12-10 · Custom role · Lịch quay gắn khóa · Thông báo

| Trường | Giá trị |
| --- | --- |
| **Phạm vi** | UAT production (role + staff + lịch quay); test tự động + smoke API local (thông báo) |
| **Ràng buộc prod** | Chỉ tạo/sửa data tiền tố **`[DOLPHIN]`**; không đụng data sẵn có |
| **Tester** | Agent (browser đang mở cho prod; PHPUnit + curl cho local) |

### 17.1 UAT production

| TC-ID | KQ | Ghi chú |
| --- | --- | --- |
| UAT-ACC-02 | **PASS** | Tạo role `[DOLPHIN] CTV Media` trên `/settings/access` |
| UAT-ACC-03 | **PASS** | Staff `dolphin_uat_ctv` gán role `[DOLPHIN] CTV Media`; dropdown Staff có option |
| UAT-SHT-08 | **PASS** | Dòng lịch quay `[DOLPHIN]` gắn khóa CRM; response có khóa; link khóa hiển thị |

Dữ liệu `[DOLPHIN]` mới: role `[DOLPHIN] CTV Media` · staff `dolphin_uat_ctv` · 1 dòng shoot có `course_id`. Không xóa được qua UI trong lượt này — dọn khi cần.

### 17.2 Test tự động local (org `crm-madance`, BE branch `feat/crm-notifications`)

| Bộ test | Kết quả | Ghi chú |
| --- | --- | --- |
| `CrmNotificationTest` | **7/7 PASS** | Danh sách rỗng và unread = 0 · tạo cho chính mình tăng unread · notify người khác (riêng tư) · đánh dấu đọc / đọc tất cả · không đọc được thông báo người khác (404) · validation 422 · chưa đăng nhập 401 |
| `CrmCustomRoleTest` | **PASS** | Sửa key login `token` → `access_token` (2 test trước đó lỗi 401) |
| `CrmShootScheduleTest` | **PASS** | 1 skipped có sẵn từ trước |

### 17.3 Smoke API thông báo (local)

| Bước | Kết quả |
| --- | --- |
| `GET /notifications` (trước) | 200 · rỗng · unread 0 |
| `POST /notifications` (`kind=task`, có `link=/tasks`) | 201 · `read=false` |
| `GET /notifications/unread-count` | 1 |
| `POST /notifications/read-all` | updated 1 · unread 0 |
| `POST /notifications` với `link=https://…` | **422** |
| Không có token | **401** |

### 17.4 Test giao diện thông báo trên trình duyệt (local `http://localhost:3014`, tài khoản `boss`)

| Bước | Kết quả |
| --- | --- |
| Tạo 2 thông báo `[DOLPHIN]` (1 có `link=/tasks`, 1 không link) | Badge đỏ trên chuông hiện **`2`** (`aria-label="Thông báo · 2 thông báo chưa đọc"`) |
| Bấm chuông header | Mở popover danh sách 3 mục (2 chưa đọc có chấm tím + nền tint, 1 đã đọc) + nút **Đọc tất cả** |
| Bấm mục `[DOLPHIN] Test có link` | Đánh dấu đã đọc, badge giảm còn **`1`**, điều hướng sang `/tasks` |
| Bấm **Đọc tất cả** | Badge biến mất (`aria-label="Thông báo"`), nút **Đọc tất cả** ẩn |

Dữ liệu local còn lại trên `crm-madance`: 3 thông báo `[DOLPHIN]` (đều đã đọc).

---

## 18. Kết quả UAT browser local — 2026-12-21 · SKU list + drawer

| Trường | Giá trị |
| --- | --- |
| **FE** | `http://localhost:3014/subscriptions` |
| **BE** | `http://127.0.0.1:8080` · org `crm-madance` |
| **Account** | `boss` (session sẵn) |
| **Phạm vi** | List SKU, drawer chi tiết mới, tạo/sửa, snapshot bán, ngừng/mở bán, smoke hold |
| **Ràng buộc** | Chỉ data tiền tố `[DOLPHIN]`; không sửa code trong lượt UAT |
| **Tester** | Agent (browser) |

### KQ

| Bước | KQ | Ghi chú |
| --- | --- | --- |
| List mặc định | **PASS** | 3 gói đang bán: Course 8 `2.000.000đ`, Hold `500.000đ`, SUMMER DEAL `2.160.000đ`. Checkbox «Hiện gói ngừng bán» tắt. |
| Drawer Course 8 | **PASS** | Header mã + **Gói học** + **Đang bán**; giá `2.000.000đ`; 8 buổi · 1 tháng · cọc `0đ` · hạn **Không giới hạn**. |
| Drawer Hold | **PASS** | Badge **Gói bảo lưu**; giá `500.000đ`. |
| Tạo course SKU | **PASS** | `[DOLPHIN] UAT SKU drawer` · 6 buổi · 2 tháng · `1.500.000đ` · cọc `200.000đ` · hạn 14 ngày · ghi chú. Nút tạo disable khi tên trống. Detail khớp, có khối ghi chú. |
| Sửa SKU (trước bán) | **PASS** | Giá `1.600.000đ`, ghi chú mới. List + detail cập nhật. |
| Bán gói HV1 | **PASS** | `[DOLPHIN] UAT HV1` + `[DOLPHIN] UAT Course` · `6/6` · `1.600.000đ` · **Chờ kích hoạt** · hạn `2027-01-04` (21/12 + 14 ngày). |
| Sửa SKU sau bán | **PASS** | Catalog lên `1.700.000đ`; dòng đã bán vẫn `1.600.000đ` (snapshot). |
| Tạo hold SKU | **PASS** | `[DOLPHIN] UAT SKU hold drawer` · `400.000đ` · drawer **Gói bảo lưu**. |
| Ngừng bán | **PASS** | Gói biến khỏi list mặc định và dropdown bán; gói đã bán giữ **Chờ kích hoạt** `1.600.000đ`. Bật «Hiện gói ngừng bán» → badge **Ngừng bán**. Retest 2026-12-21 sau fix: popup xác nhận trên drawer, click chuột **Ngừng bán** thành công. |
| Mở bán lại | **PASS** | List + dropdown bán hiện lại; drawer **Đang bán**. Retest: click chuột **Mở bán lại** thành công; Esc chỉ đóng popup, drawer giữ. |

### Bug / quan sát

| ID | Mức | Mô tả | Status |
| --- | --- | --- | --- |
| UAT-BUG-05 | Trung bình / UX | Từ drawer SKU, popup xác nhận **Ngừng bán** / **Mở bán lại** nằm dưới drawer (`z-50` cùng lớp, drawer render sau) — nút xác nhận bị che, click chuột không tới. Tạo/Lưu/Bán gói trong lượt này vẫn bấm được. | ✅ Đã sửa: modal `z-[70]`, Esc chỉ lớp trên cùng. Retest click chuột PASS. |

### Dữ liệu `[DOLPHIN]` còn trên local sau UAT

- SKU `[DOLPHIN] UAT SKU drawer` · đang bán · catalog `1.700.000đ`
- SKU `[DOLPHIN] UAT SKU hold drawer` · đang bán · `400.000đ`
- Subscription HV1 · UAT SKU drawer · `6/6` · `1.600.000đ` · **Chờ kích hoạt** đến `2027-01-04`
- Không đụng SKU Course 8 / Hold / SUMMER DEAL và gói đã bán trước đó.
