# Access — FE

Ma trận Boss: `/settings/access` → `PUT /crm/{org}/access`.

- Nav keys: xem `lib/access.ts` / `lib/nav.ts` (`overview`, `schedule`, `shootSchedule`, `courses`, …).  
- `hasNav(role, key)` khớp BE: boss luôn; map `items[key] !== false`; default theo role.  
- Path MA whitelist: `isMaAllowedPath` trong `lib/access.ts` — gồm `/overview`, `/schedule`, tasks, catalog, finance, `/receipt` (nav `ledger` hoặc `collect`), ops (kể `/parking`), growth (`/promotion` `/follow-up` `/campaigns`), shoot, staff (boss), access. Public `/r` không login.  
- Sửa quà sau nhận: `canEditReceivedGift` — boss luôn; khác theo `gifts.edit` (mặc định owner).  
- `homePathForRole` MA: ưu tiên `/overview` nếu có nav.  
- Teacher: ẩn PII HV trên UI khi API trả phone rỗng.

## Role tùy chỉnh (MA, optional theo merchant)

- 5 role hệ thống + Boss **không đổi**. Studio có thể thêm role riêng (`custom_roles`) — Boss trên `/settings/access` («+ Thêm role», chọn base).
- GET `/access` trả `custom_roles`; store `customRoles` + cột ma trận động.
- Staff dropdown gồm role custom; quyền cứng FE (`canSeeMoney`…) resolve qua `roleBase()` = `base` của custom.
- Demo Dexie: không tạo custom (chỉ MA).

## Multi-role (1 user · nhiều chức vụ)

- BE lưu `organization_user_roles`; API trả `role` (primary) + `roles[]`.
- FE: `User.roles`, form `/staff` chọn nhiều chip; `hasNavAny` / `canSeeMoney(roles)` / `isMaAllowedPath(roles)` = **union**.
- Boss không gắn kèm role khác.

Chi tiết API: backend `context/crm/access.md` · `staff.md`.
