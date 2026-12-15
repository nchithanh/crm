# MA · Courses API (FE)

Khi `authMode=ma`, `/courses` dùng Laravel thay Dexie.

## Client

| File | Vai trò |
| --- | --- |
| `lib/api/crm-courses.ts` | CRUD · `GET …/classes` · `GET …/series` · `POST …/generate-classes` · `POST …/open-next-term` |
| `components/course-series-history.tsx` | Timeline kỳ + accordion buổi (load classes khi mở) |
| `lib/course-generate-preview.ts` | Preview tuần + session (day/start/end/enabled) |
| `components/course-generate-classes-drawer.tsx` | Lịch + bulk tuần + list buổi (giờ riêng) → gửi `sessions` |
| `lib/actions.ts` → `createCourse` | MA: gọi API — **không** sinh classes |
| `app/courses/page.tsx` | List + tạo drawer |
| `app/courses/view/page.tsx` | Hub MA detail theo `?code=` (1 HTML static; không `/courses/{id}`) |
| `lib/course-href.ts` | `courseDetailHref` — MA → view?code= |

SoT BE: `products/saas/backend/context/crm/courses.md`.

## Hành vi

- **Hướng B (contract):** 1 `GET /courses` row = **chương trình**; `series_term` = `term_no` kỳ hiện tại; `current_term_id`; `start_day`/`end_day` kỳ hiện tại; `GET …/series` = các kỳ (`id` = term id); `GET …/classes?term_id=`; `open-next-term` / `generate-classes` trên cùng course id.
- Tạo khóa chỉ lưu khung + lịch mẫu (`weekdays`, giờ, `session_count`). Legacy A: 1 course = 1 kỳ; `end_day` input lúc tạo = `program_end_day` (biên chương trình, nullable).
- Detail MA: `/courses/view/?code={code}` + `GET /courses/by-code/{code}` (tránh 404 Pages với id số).
- Sinh buổi = CTA trên detail → drawer → `POST /courses/{id}/generate-classes` với:

```json
{ "sessions": [{ "day": "YYYY-MM-DD", "start": "HH:mm", "end": "HH:mm" }] }
```

- Sau generate: BE set `end_day` kỳ; **không** tự tạo kỳ sau. Carry gói nếu kỳ có `previous_course_id`.
- **Sinh kỳ kế tiếp:** `POST /courses/{id}/open-next-term` `{ sessions }` = tạo kỳ N+1 **+** sinh buổi một bước. FE drawer mode `open-next`.
- Payload: `series_*` / `next_course_id` / `next_course_code` / `program_end_day` / `next_term_needs_generate` (stub cũ).
- UI: banner warn «Chưa có kỳ kế tiếp» chỉ khi `term_count <= 1` (đã sinh buổi, chưa từng mở kỳ sau). Kỳ cuối của CT ≥2 kỳ → «Đang ở kỳ cuối»; CTA «Sinh kỳ kế tiếp» vẫn có.
- **Lịch sử kỳ:** `GET /courses/{id}/series` → timeline + accordion buổi (cùng trang detail, không navigate sang course khác).
- Thiếu giờ trên session → BE dùng giờ mẫu khóa.
- Phòng: buổi đang nhận `room_id` copy từ khóa — **TODO liên kết room** (chọn phòng theo buổi lúc sinh / sau sinh; chưa có trên payload `sessions`).
- Phân quyền: xem = nav `courses`; tạo/sinh = `courses.actions` (`canCourseAction` / BE `hasCourseAction`).
- Lần đầu only (`classes_generated`); sinh thêm tuần = TODO.
- Deactivate / activate endpoint riêng. DELETE chỉ khi chưa start + chưa generate.
- Students / subscriptions tab ẩn trên MA (chưa API).

## TODO

- **Liên kết room** trên generate-classes (`sessions[].room_id` hoặc tương đương) + UI chọn phòng
- Sinh thêm tuần sau lần đầu
- PATCH giờ / phòng buổi sau generate
- Rooms catalog · roster / enroll / điểm danh
