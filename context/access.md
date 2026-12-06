# Access — FE

Ma trận Boss: `/settings/access` → `PUT /crm/{org}/access`.

- Nav keys: xem `lib/access.ts` / `lib/nav.ts` (`overview`, `schedule`, `shootSchedule`, `courses`, …).  
- `hasNav(role, key)` khớp BE: boss luôn; map `items[key] !== false`; default theo role.  
- Path MA whitelist: `isMaAllowedPath` trong `lib/access.ts` — gồm `/overview`, `/schedule`, tasks, catalog, finance, ops, shoot, staff (boss), access.  
- `homePathForRole` MA: ưu tiên `/overview` nếu có nav.  
- Teacher: ẩn PII HV trên UI khi API trả phone rỗng.

Chi tiết API: backend `context/crm/access.md`.
