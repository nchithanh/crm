# Flows — nghiệp vụ xương sống (MA)

1. **Master:** Branch → Room + Teacher cùng CN.  
2. **Khóa (B):** tạo chương trình (+ kỳ 1) → generate classes theo kỳ → open-next kỳ (cùng CT).  
3. **Bán gói:** SKU → Subscription (`pending` nếu `day` tương lai / `pending:true`); `POST …/activate` gắn `term_id`.  
4. **Thu phí:** Collect-fees / receivables → Payment (`PT-YYMM-XXXX`) → xuất phiếu A4 `/receipt?id=`.  
5. **Điểm danh:** Chỉ gói `active` → trừ `remaining_sessions`.  
6. **Bảo lưu:** Xin hold khi đã active (khác case chưa kích hoạt — không cần hold).  
7. **Giữa khóa / xuyên kỳ:** SKU đủ buổi/giá; hết buổi kỳ → carry đổi `term_id`.  
8. **Thuê phòng / lịch quay / tác vụ:** độc lập tương đối; shoot theo ma trận `shootSchedule`.  
9. **Tuyển sinh:** Link CTA → lead (CTV sau ghi đè) → chăm sóc → `won` mới convert HV.  
10. **Bán / ghi danh:** quote promotion + point → snapshot trên subscription + quà (hiện vật / giữ xe / bảo lưu buổi).  
11. **Giữ xe:** vận hành trừ buổi trên `/parking`; bảo lưu lớp vẫn SKU hold + trừ gift hold khi duyệt.

Chi tiết màn hình: `documentations/pages.md`.  
Chi tiết API: backend `context/crm/{feature}.md`.
