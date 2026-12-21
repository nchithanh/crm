# Design language — Dolphin CRM

SoT visual FE. Brand **một màu** `#5d5cc4` mọi lĩnh vực.

## Tokens

| Token | Giá trị |
| --- | --- |
| `--brand-50` | `#f1f1f9` |
| `--brand-500` | `#5d5cc4` |
| `--brand-600` | `#4948a4` (hover) |
| `--brand-700` | `#3c3b87` |
| Nền app | `#f6f5fc` |
| Border | `#e7e5f3` |

## Surfaces

- Card: trắng, radius 12–16px, viền + bóng mềm (`.crm-card-elev`).  
- Nút primary: bóng brand (`.crm-btn-elev`).  
- Icon tile: nền `--brand-50`, icon `--brand-600` (`.crm-icon-tile`).  
- Badge: pill. Semantic (success/warning/danger) tách brand.
- MA tuyển sinh / giữ xe: cột pipeline, chip loại ưu đãi, chip kênh CTA, KPI buổi còn dùng nền semantic (sky / slate / amber / green / rose). Brand tím chỉ CTA / nav active. Lead **Mất** = danger (hồng).

## Shell

- Sidebar desktop **nền sáng**; active `--nav-active` bo 12px.  
- Mobile: bottom tab 5 mục, viên nổi; mục giữa nhô; tab 5 = `/menu` (không drawer trái).  
- FAB Zalo desktop; mobile support trong `/menu` tab Hỗ trợ.

## Loading / API

Mọi thao tác gọi API: `Button busy` / spinner **ngay lúc bấm** (không chờ response mới khóa).

### Skeleton (first load)

Preset trong `components/skeletons.tsx` (dùng `Skeleton` pulse brand-50):

| Preset | Dùng khi |
| --- | --- |
| `OverviewSkeleton` / `CardGridSkeleton` | Dashboard, tài chính tổng quan |
| `PageListSkeleton` | Danh sách (HV, GV, bảo lưu, điểm danh) |
| `TableSkeleton` | Bảng filter (lớp, khóa, công nợ, sổ thu) |
| `CalendarSkeleton` | Lịch tuần / phòng / lịch quay |
| `DrawerSkeleton` | Drawer class / teacher / student đang tải |

Quy ước MA: `loading && empty` → skeleton; có data cũ thì giữ UI + spinner nhẹ (không flash trống).

Đổi visual → cập nhật file này + `documentations/changelog.md` cùng task.

## Thông báo thành công / thất bại

- Toast góc phải trên (`SuccessPopup`, mount trong `AuthGate`), dưới header, `z-[90]`. `notifySuccess(msg)`: icon check xanh, tự đóng ~3s, bấm để đóng.
- Lỗi API `crmFetch` / `crmUpload` (4xx / 5xx / mạng, trừ 401): cùng toast, tự đóng ~5s. 5xx có link Zalo support.
- Confirm: lỗi vẫn hiện trong popup và thêm toast. Validate từng field vẫn inline (rose). Không dùng dòng chữ xanh inline cho thành công.

## Xác nhận thao tác quan trọng

- Hủy / khóa / xóa / thao tác không hoàn tác → `ConfirmDialog` (nền mờ, icon cảnh báo, tiêu đề hỏi thẳng, nêu hệ quả bằng gạch đầu dòng).
- Nút xác nhận `danger` (đỏ `rose-600`); nút phụ «Quay lại» outline. Lỗi API hiện trong popup, không đóng.
- Không dùng `window.confirm` mới.
- **Mọi CTA ghi dữ liệu** (tạo / lưu / sửa / xóa / đổi trạng thái / điểm danh / bảo lưu / thu tiền / ghi danh / phân công / cấu hình quyền…) đều hỏi xác nhận trước, cả nhánh MA (API) lẫn demo (Dexie). Dùng hook `useConfirmAction()` (`components/confirm-action.tsx`): `const guard = useConfirmAction();` → `guard.ask({ title, message, confirmLabel, tone }, run)` → render `{guard.dialog}` ở **gốc component**, ngoài drawer/modal/form (tránh bị cắt bởi overflow/transform). `run` **throw** `Error` để lỗi hiện trong popup (popup giữ nguyên để sửa).
- Overlay: drawer `z-50`; teacher drawer `z-[60]`; modal / `ConfirmDialog` `z-[70]` (luôn trên drawer); command palette / lightbox `z-[80]`; toast thành công/lỗi `z-[90]`. Esc chỉ đóng lớp overlay trên cùng. Toast không khóa overlay.
- Không hỏi xác nhận: copy / chia sẻ / mở Zalo / điều hướng / lọc / đánh dấu đã đọc từng thông báo / form công khai `/r/[slug]`.

## Chip ID & liên kết liên quan

- Mọi id quan hệ (học viên, khóa, lớp, GV, phiếu bảo lưu, khoản thu, gói) hiện bằng `EntityRef` (`components/entity-ref.tsx`): chip `#id` font mono; có `href` thì là link tới chi tiết, không có thì chỉ hiển thị.
- Chi tiết MA mở bằng drawer trên trang list với query `?open=<id>` (`lib/open-param.ts`); không dùng `/…/[id]` (demo Dexie).
