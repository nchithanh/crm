# Domain — entity FE (MA)

Khớp backend `context/crm.md`. FE không tự bịa quan hệ.

| Entity | Ý nghĩa vận hành | API / lib chính |
| --- | --- | --- |
| Branch | Chi nhánh lọc toàn app | `/branches` |
| Room | Phòng học + lịch trống | `/rooms` |
| Teacher | GV + hồ sơ | `/teachers` |
| Course | **B (ship):** 1 row = chương trình; N kỳ = `course_terms`. SoT BE `context/crm/courses.md` | `/courses` |
| Class | Buổi học (B: thuộc `term_id`) | `/classes` |
| Student | Học viên | `/students` |
| SKU | Gói bán `course` \| `hold`; `activation_window_days` (optional). UI `/subscriptions`: list tên/giá/trạng thái; drawer chi tiết (giá + thẻ facts) / thêm / sửa / ngừng bán; sửa không đổi subscription đã bán | `/skus` |
| Subscription | Gói đã bán / mid-course; `pending` + `POST …/activate` theo `term_id`. SoT BE `subscriptions.md` | `/subscriptions` |
| Attendance | Điểm danh buổi → trừ remaining | `/classes/{id}/attendance` |
| Hold | Bảo lưu | `/holds` |
| RoomBooking | Thuê phòng ngoài | `/room-bookings` |
| Installment / Payment | Công nợ / phiếu thu | finance APIs |
| ShootSchedule | Lịch quay | `/shoot-schedules` |
| Task | Tác vụ nội bộ | `/tasks` |
| RoleAccess | Ma trận menu + task + courses.actions + `gifts.edit` | `/access` |
| Campaign / Collaborator | Link CTA + CTV (NV hoặc cộng tác viên) | `/campaigns` |
| Lead | Pipeline studio; convert chỉ `won` | `/leads` |
| Promotion / Gift / Point | Giảm lúc bán; quà theo sub; point + ân hạn | `/promotions` · `/gift-items` · `/point-settings` |
| Parking | Trừ buổi giữ xe, không đụng điểm danh | `/parking` |

Luật trừ buổi / bảo lưu / conflict phòng: **backend** `attendance.md` · `holds.md` · `room-bookings.md` · `classes.md`.
