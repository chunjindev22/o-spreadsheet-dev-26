# AGENTS.md — Hướng dẫn cho AI Agent (`o-spreadsheet-dev-26`)

> **QUY TẮC SỐ 1 (TIẾT KIỆM THỜI GIAN & CONTEXT):**
> **KHÔNG** đọc hoặc scan toàn bộ thư mục `source/` hoặc `winbox/` trừ khi cần kiểm tra một API nội bộ chưa có trong tài liệu.
> Toàn bộ kiến thức, chữ ký API, hợp đồng registry và các lỗi bẫy đã được tổng hợp sẵn trong:
> - Skill chính: [`./skills/o-spreadsheet-winbox-dev/SKILL.md`](./skills/o-spreadsheet-winbox-dev/SKILL.md)
> - Tham chiếu `o-spreadsheet` v20: [`./skills/o-spreadsheet-winbox-dev/references/o-spreadsheet-v20-internals.md`](./skills/o-spreadsheet-winbox-dev/references/o-spreadsheet-v20-internals.md)
> - Tham chiếu `WinBox.js` 0.2.82: [`./skills/o-spreadsheet-winbox-dev/references/winbox-internals-and-gotchas.md`](./skills/o-spreadsheet-winbox-dev/references/winbox-internals-and-gotchas.md)
> - Bản đồ mã nguồn `winbox-plugin`: [`./skills/o-spreadsheet-winbox-dev/references/winbox-plugin-map.md`](./skills/o-spreadsheet-winbox-dev/references/winbox-plugin-map.md)
> - Ví dụ mẫu thực hành (Code & Walkthrough): [`./skills/o-spreadsheet-winbox-dev/examples/`](./skills/o-spreadsheet-winbox-dev/examples/03-end-to-end-prompt-walkthrough.md)

---

## Cấu trúc Repository

- `winbox-plugin/` — Package độc lập `@o-spreadsheet/winbox-plugin` (TypeScript, esbuild, Vitest, demo & `dist-static/`). **Đây là nơi chỉnh sửa mã nguồn chính.**
- `docs/` — Prompt mẫu, quy tắc cho AI Agent (`AGENTS.md`, `AGENT_PROMPTS.md`) và skill (`docs/skills/o-spreadsheet-winbox-dev/`).
- `source/` — Mã nguồn tham chiếu upstream `@odoo/o-spreadsheet` (`20.0`). **Không sửa đổi.**
- `winbox/` — Mã nguồn tham chiếu upstream `nextapps-de/winbox` (`0.2.82`). **Không sửa đổi.**

---

## Lệnh chuẩn (chạy tại `winbox-plugin/`)

```bash
npm run typecheck     # tsc --noEmit
npm test              # vitest run (JSDOM + MockWinBox)
npm run build         # dist/ (index.esm.js, index.cjs, winbox-plugin.iife.js, winbox-plugin.css, index.d.ts)
npm run build:static  # npm run build + sinh dist-static/ chạy không cần Node.js server
npm run demo          # npm run build + server demo tại http://127.0.0.1:4173/demo/
```

---

## Top 10 Quy tắc Bắt buộc (Tránh lỗi bẫy)

1. **Mutators trong `SpreadsheetStore` phải trả về `void`:** `proxifyStoreMutation` chặn mọi method liệt kê trong `mutators = [...] as const` và trả về `undefined`. Đặt dữ liệu đọc qua `get ...()` và bọc state bằng `owl.proxy(...)`.
2. **Không bọc `owl.proxy` quanh DOM / `WinBoxInstance`:** Giữ các instance WinBox thật trong `new Map<string, WinBoxInstance>()` riêng.
3. **Dùng `instance.window || instance.dom`:** Bản `winbox.bundle.min.js` (Closure Compiler) đổi tên `dom` thành `g` và chỉ export `instance.window`.
4. **Hủy `startDnd` của lưới khi mở WinBox trên `pointerdown`:** `GridOverlay` chạy `iconsOnCellRegistry.onClick` ngay lúc `pointerdown`. Phải dùng `runAfterPointerRelease(...)` / `cancelSpreadsheetPointerDrag()` trong `src/pointer_guard.ts` để tránh kẹt kéo chuột.
5. **Trung hòa `.modal` của Bootstrap 5 & không đặt `overflow: hidden` lên `.winbox`:** Bootstrap đặt `.modal { display: none }`, còn `overflow: hidden` cắt mất nền `.winbox.modal:after`.
6. **Escape `(` và `)` thành `%28` / `%29` trong URL markdown link:** Parser `MARKDOWN_LINK_REGEX` (`/^\[(.+)\]\((.+)\)$/`) sẽ lỗi nếu URL hoặc HTML chứa dấu ngoặc đơn hoặc `\n`.
7. **Không truyền `version: 20` dạng số vào `WorkbookData`:** `o-spreadsheet` ánh xạ số nguyên qua `LEGACY_VERSION_MAPPING` (`20 -> "18.0.2"`) và chạy migration cũ làm mất dữ liệu ô chuỗi. Luôn dùng `helpers.createEmptyWorkbookData().version`.
8. **Chữ ký `compute` của `functionRegistry` nhận `Arg` (không phải `Maybe<FunctionResultObject>`):** Luôn trích xuất giá trị vô hướng qua `isMatrix(arg) ? arg[0]?.[0] : arg`.
9. **Tách `winbox` khỏi bundle IIFE/CJS/ESM:** `scripts/build.mjs` ánh xạ `winbox` sang `globalThis.WinBox || {}` ở IIFE và đặt external ở ESM/CJS.
10. **Cập nhật cả `dist/` và `dist-static/` sau khi sửa code:** Chạy `npm run typecheck && npm test && npm run build:static` trước khi kết thúc task.
