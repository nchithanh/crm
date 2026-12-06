# Access — FE

Ma trận Boss: `/settings/access` → `PUT /crm/{org}/access`.

- Nav keys: xem `lib/access.ts` / `lib/nav.ts` (`shootSchedule`, `courses`, …).  
- `hasNav(role, key)` khớp BE: boss luôn; map `items[key] !== false`; default theo role.  
- Path MA whitelist: `lib/access.ts` (`TEACHER_PATHS`, `canSeeNavHref`).  
- Teacher: ẩn PII HV trên UI khi API trả phone rỗng.

Chi tiết API: backend `context/crm/access.md`.
