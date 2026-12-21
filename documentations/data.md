# Data — MA vs demo

| Nguồn | Khi nào | Ghi chú |
| --- | --- | --- |
| CRM API | `authMode=ma` + JWT | `lib/api/crm-*.ts` · org trong token |
| Dexie | Demo vertical + PIN | Seed local — **không** đồng bộ MA |

## MA — map lib

| Domain | Client / hook |
| --- | --- |
| Courses / rooms / teachers / classes | `crm-courses` · `crm-rooms` · `crm-teachers` · `crm-classes` · `use-ma-catalog-data` (dùng bởi `/classes`, `/schedule`, `/overview`) |
| Overview / schedule (MA) | Cùng catalog + `use-finance-data` + `use-ma-tasks-data` + `use-holds-data`; kéo lịch → `apiUpdateClass` |
| Students / SKU / subscriptions | `crm-students` · `crm-skus` · `crm-subscriptions` |
| CTA / lead / promotion / parking | `crm-growth` · public CTA `/crm/public/{orgCode}/cta/{slug}` (`NEXT_PUBLIC_CRM_ORG_CODE`, mặc định `crm-madance`) |
| Finance | `crm-finance` · `use-finance-data` · phiếu A4 `/receipt` (`GET /payments/{id}`) |
| Ops (attendance, holds, bookings) | `crm-operations` · `ma-operations-actions` |
| Shoot | `crm-shoot-schedule` · `shoot-schedule-ops` |
| Tasks / staff / access | xem `ma-tasks-api.md` · `ma-staff.md` · `ma-access.md` |

Nav badges MA: `lib/nav-badges.ts` đếm từ API theo chi nhánh.

Chi nhánh sidebar MA: load `/branches` (không Dexie).

Command Palette (`components/command-palette.tsx`): **demo** = Dexie liveQuery; **MA** = fetch song song `crm-students` / `crm-courses` / `crm-classes` / `crm-teachers` / `crm-rooms` / `crm-tasks` (+ `fetchMaInstallments({ status: "open" })` khi `canSeeMoney`) khi mở palette. Lead / Dexie installment chỉ demo.
