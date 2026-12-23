# Architecture — CRM FE

| Layer | Path |
| --- | --- |
| App Router | `app/**/page.tsx` |
| Shell / nav | `components/shell.tsx` · `lib/nav.ts` · `lib/access.ts` |
| MA API clients | `lib/api/crm-*.ts` |
| Demo Dexie | `lib/` stores + `data/` seed |
| Ops helpers | `lib/ops/` · `lib/shoot-schedule-ops.ts` |
| i18n | `lib/copy.ts` |
| Tokens | `app/globals.css` (`--brand-*`) |

**MA:** `NEXT_PUBLIC_CRM_API_URL` → `api` host (`:8080` local). JWT + `organization_id` trong storage. Public CTA: `NEXT_PUBLIC_CRM_ORG_CODE` (mặc định `crm-madance`). Landing runtime: `/r/?slug=` (+ 404 `/r/{slug}`).  
**Pages deploy:** root domain CRM, không `basePath`; `BuildUpdateGuard` + `build-id.json`.

Khi thêm màn MA: page + access path + nav + API lib + **documentations/pages.md** + changelog.

**Khóa / gói (ship B):** `courses` = chương trình, `course_terms` = kỳ; sub `course_id` + `term_id` + `pending`/activate. Chi tiết: `products/saas/backend/context/crm/courses.md`, `subscriptions.md`.

**Header desktop:** CTA thu phí / điểm danh / ghi danh / báo cáo theo **role**. Search + Command Palette (Ctrl+K, FAB) dùng chung **MA + demo**. Phiếu A4 `/receipt` MA đọc finance API.
