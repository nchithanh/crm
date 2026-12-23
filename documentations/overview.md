# Overview — Dolphin CRM FE

Product: **Dolphin Edu CRM**. Terminology: **Khóa** / **Buổi**. Accent `#5d5cc4`. Shell SSI-inspired — SoT `context/design-language.md`.

## Chế độ

| | MA Dance | Demo |
| --- | --- | --- |
| Login | Username / password → `POST /crm/login` | PIN Dexie |
| Data | Laravel CRM API (`crm-madance`) | IndexedDB |
| Spec nghiệp vụ | Backend `context/crm/*` + docs này | Seed demo — không override MA |

Staff MA mẫu: `boss` / `ma@2026` · `admin` (owner) · `e2e_*` roles — mật khẩu cùng `ma@2026` (xem báo cáo E2E).

## Stack

Next.js App Router · TypeScript · Tailwind + CSS tokens · Dexie (demo) · fetch JWT (MA).

`npm run dev` → http://127.0.0.1:3014  

Live: https://crm.dolphin-software.io.vn/ (GitHub Pages root, không `basePath`). CI: `.github/workflows/deploy-pages.yml`.  
`BuildUpdateGuard` + `public/build-id.json` chống cache PWA.

## IA nhanh

**Tổng quan** + **Lịch** (nav top) · Quản lý (HV, khóa, buổi, GV, phòng, subscription) · Tuyển sinh (mid-course, promotion, chăm sóc lead, link CTA) · Tài chính · Vận hành (điểm danh, bảo lưu, **giữ xe**, task, đặt phòng, lịch quay) · Hệ thống (access, staff, guide).

MA: `/overview` và `/schedule` mở theo ma trận `overview` / `schedule` (boss luôn); home mặc định `/overview`.

Chi tiết route: [pages.md](./pages.md). Context domain/flows: `../context/`.
