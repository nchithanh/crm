# Dolphin CRM FE — agent context

Repo CRM (nested): path `products/saas/crm/` · dev `:3014` · product display **Dolphin Edu CRM**.

Hai chế độ:

| Mode | Auth | Data |
| --- | --- | --- |
| **MA Dance** | `POST /crm/login` → JWT | API Laravel `products/saas/backend` org `crm-madance` |
| **Demo vertical** | PIN Dexie | Local IndexedDB — **không** là SoT nghiệp vụ MA |

## Đọc trước khi làm (bắt buộc)

1. **`AGENTS.md`** (file này)
2. **`documentations/README.md`** → `overview.md` / `pages.md` / `data.md` theo việc
3. **`context/`** — product, domain, flows, architecture, constraints, design-language, access
4. Nếu đụng API / luật trừ buổi / bảo lưu / tài chính → **backend** `products/saas/backend/context/crm.md` + `context/crm/{feature}.md`

Không lấy marketing site, Dolphin Edu (`dolphin_edu`), hay POS làm spec CRM.

## Cùng task (bắt buộc)

| Đổi | Cập nhật |
| --- | --- |
| Route / hành vi màn hình / nav | `documentations/pages.md` (+ `overview.md` nếu IA) |
| Nguồn data MA vs demo / adapter | `documentations/data.md` |
| Domain / flow nghiệp vụ FE | `context/domain.md` · `context/flows.md` |
| Stack / MA API map | `context/architecture.md` |
| Giới hạn / BUG đã biết | `context/constraints.md` |
| Visual / shell | `context/design-language.md` |
| Không nhỏ | + `documentations/changelog.md` (ngày) |

Rules local: `.cursor/rules/docs-first.mdc` · `confirm-before-acting.mdc` (nếu có).  
Workspace eco: `.cursor/rules/dolphin-crm.mdc`.

## Lệnh

```bash
npm run dev   # http://127.0.0.1:3014
```

Live: `https://crm.dolphin-software.io.vn/` (Pages).
