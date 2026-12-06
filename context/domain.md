# Domain — entity FE (MA)

Khớp backend `context/crm.md`. FE không tự bịa quan hệ.

| Entity | Ý nghĩa vận hành | API / lib chính |
| --- | --- | --- |
| Branch | Chi nhánh lọc toàn app | `/branches` |
| Room | Phòng học + lịch trống | `/rooms` |
| Teacher | GV + hồ sơ | `/teachers` |
| Course | Khóa (chưa buổi cho đến generate) | `/courses` |
| Class | Buổi học | `/classes` |
| Student | Học viên | `/students` |
| SKU | Gói bán `course` \| `hold` | `/skus` |
| Subscription | Gói đã bán / mid-course | `/subscriptions` |
| Attendance | Điểm danh buổi → trừ remaining | `/classes/{id}/attendance` |
| Hold | Bảo lưu | `/holds` |
| RoomBooking | Thuê phòng ngoài | `/room-bookings` |
| Installment / Payment | Công nợ / phiếu thu | finance APIs |
| ShootSchedule | Lịch quay | `/shoot-schedules` |
| Task | Tác vụ nội bộ | `/tasks` |
| RoleAccess | Ma trận menu + task + courses.actions | `/access` |

Luật trừ buổi / bảo lưu / conflict phòng: **backend** `attendance.md` · `holds.md` · `room-bookings.md` · `classes.md`.
