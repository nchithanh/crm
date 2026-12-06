# Constraints / known gaps

| ID | Mô tả | Status |
| --- | --- | --- |
| UAT-BUG-01 | Chi tiết khóa MA thiếu phòng mặc định | ✅ FE `fetchMaRooms` trên course detail |
| UAT-BUG-02 | `/attendance` chỉ hôm nay | ✅ Date picker |
| UAT-BUG-03 | Không đổi gói đã trừ khi điểm danh (BE không nhận `subscription_id`) | Backlog — xem backend `attendance.md` |
| UAT-BUG-04 | `items.courses=false` không chặn `GET /courses` | Quan sát — nav vs API; backend `access.md` |

Khác:

- Room booking **chưa** conflict với `classes`.  
- Demo Dexie ≠ MA API — đừng copy luật demo sang MA khi chưa có trong backend context.  
- Soft-disable phòng: API `DELETE` → inactive; UI list có thể chưa có nút xóa rõ.
