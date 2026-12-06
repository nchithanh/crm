# Flows — nghiệp vụ xương sống (MA)

1. **Master:** Branch → Room + Teacher cùng CN.  
2. **Khóa:** Tạo Course (+ GV, phòng) → `generate-classes` → Classes.  
3. **Bán gói:** SKU `kind=course` → Subscription (+ `student_id`, `course_id`) → thường sinh Installment.  
4. **Thu phí:** Collect-fees / receivables → Payment (`PT-YYMM-XXXX`).  
5. **Điểm danh:** Chọn ngày trên `/attendance` hoặc drawer buổi → mark → trừ `remaining_sessions`.  
6. **Bảo lưu:** Xin → (mua SKU hold nếu gói &lt; 3 tháng) → Boss duyệt → chặn điểm danh trong khoảng → end.  
7. **Giữa khóa:** `/mid-course-enroll` → prorate buổi còn lại.  
8. **Thuê phòng / lịch quay / tác vụ:** độc lập tương đối; shoot theo ma trận `shootSchedule`.

Chi tiết màn hình: `documentations/pages.md`.  
Chi tiết API: backend `context/crm/{feature}.md`.
