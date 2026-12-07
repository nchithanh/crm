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
