# Bộ Prompt Mẫu cho AI Agent (`o-spreadsheet` + `WinBox`)

Các prompt dưới đây giúp AI Agent nắm ngay toàn bộ kiến trúc và quy ước của dự án trong vài giây mà **không cần scan lại thư mục `source/` hay `winbox/`**.

> **Xem thêm bộ ví dụ code & luồng chạy mẫu:** [`docs/skills/o-spreadsheet-winbox-dev/examples/`](./skills/o-spreadsheet-winbox-dev/examples/03-end-to-end-prompt-walkthrough.md)

---

## Prompt 1 — Khởi tạo ngữ cảnh nhanh (Dùng đầu phiên chat mới)

```text
Trước khi đọc code, hãy đọc trước 2 file sau để nắm kiến trúc mà KHÔNG cần scan thư mục source/ hay winbox/:
1. docs/AGENTS.md
2. docs/skills/o-spreadsheet-winbox-dev/SKILL.md

Chỉ mở thêm các file trong docs/skills/o-spreadsheet-winbox-dev/references/ khi cần tra cứu chi tiết API của o-spreadsheet v20, WinBox 0.2.82 hoặc bản đồ file winbox-plugin/.
Sau khi đọc xong, hãy tóm tắt ngắn gọn bạn đã sẵn sàng hỗ trợ nhiệm vụ gì ở winbox-plugin/.
```

---

## Prompt 2 — Thêm tính năng mới cho `@o-spreadsheet/winbox-plugin`

```text
Đọc docs/AGENTS.md và docs/skills/o-spreadsheet-winbox-dev/SKILL.md (không cần đọc lại source/ hay winbox/).

Yêu cầu tính năng mới trong winbox-plugin/:
- Mô tả tính năng: <ĐIỀN TÍNH NĂNG CẦN THÊM, VD: thêm tham số auto-refresh hoặc nút thu gọn bên hông>
- Yêu cầu lưu trạng thái: <Transient UIPlugin/WinBoxStore | CorePlugin lưu vào JSON>
- Phạm vi ảnh hưởng:
  1. Cập nhật code trong winbox-plugin/src/ (tuân thủ CQS của WinBoxStore, pointer_guard, tương thích winbox.bundle.min.js).
  2. Bổ sung unit test trong winbox-plugin/tests/winbox_plugin.test.ts.
  3. Cập nhật demo nếu cần (demo/demo.js + scripts/build_static.mjs).
  4. Chạy kiểm tra cuối: `npm run typecheck && npm test && npm run build:static` tại winbox-plugin/.
```

<details>
<summary><b>Ví dụ thực tế đã điền sẵn (Copy chạy ngay cho Prompt 2)</b></summary>

```text
Đọc docs/AGENTS.md và docs/skills/o-spreadsheet-winbox-dev/SKILL.md (không cần đọc lại source/ hay winbox/).

Yêu cầu tính năng mới trong winbox-plugin/:
- Mô tả tính năng: Thêm công thức =WINBOX.YOUTUBE(video_id_or_url, [title], [width], [height]) chuyển ID/link YouTube thành URL embed và mở trong WinBox, đồng thời thêm nút làm mờ 50% (wb-ctrl-dim) trên thanh tiêu đề cửa sổ.
- Yêu cầu lưu trạng thái: Transient UIPlugin/WinBoxStore (không lưu vào JSON workbook).
- Phạm vi ảnh hưởng:
  1. Cập nhật code trong winbox-plugin/src/ (tuân thủ CQS của WinBoxStore, pointer_guard, tương thích winbox.bundle.min.js).
  2. Bổ sung unit test trong winbox-plugin/tests/winbox_plugin.test.ts.
  3. Cập nhật demo nếu cần (demo/demo.js + scripts/build_static.mjs).
  4. Chạy kiểm tra cuối: `npm run typecheck && npm test && npm run build:static` tại winbox-plugin/.
```

</details>

---

## Prompt 3 — Tạo một Plugin độc lập mới cho `@odoo/o-spreadsheet` v20

```text
Sử dụng kiến thức từ:
- docs/AGENTS.md
- docs/skills/o-spreadsheet-winbox-dev/SKILL.md
- docs/skills/o-spreadsheet-winbox-dev/references/o-spreadsheet-v20-internals.md

Không cần scan lại thư mục source/. Hãy tạo một plugin package độc lập mới tại <TÊN_THƯ_MỤC>/ cho @odoo/o-spreadsheet v20 với:
- Mục tiêu plugin: <MÔ TẢ PLUGIN MỚI>
- Kiến trúc chuẩn: package.json (ESM/CJS/IIFE/CSS/types), tsconfig.json, scripts/build.mjs (esbuild + globalExternalsPlugin), scripts/build_static.mjs (hỗ trợ static web & file:// offline).
- Đăng ký registry idempotent qua `.replace(...)` kèm hàm `install...()` / `uninstall...()`.
- Đầy đủ unit test Vitest + JSDOM và trang demo/ chạy được ngay.
- Xác nhận cuối cùng: `npm run typecheck && npm test && npm run build:static` pass 100%.
```

<details>
<summary><b>Ví dụ thực tế đã điền sẵn (Copy chạy ngay cho Prompt 3)</b></summary>

```text
Sử dụng kiến thức từ:
- docs/AGENTS.md
- docs/skills/o-spreadsheet-winbox-dev/SKILL.md
- docs/skills/o-spreadsheet-winbox-dev/references/o-spreadsheet-v20-internals.md

Không cần scan lại thư mục source/. Hãy tạo một plugin package độc lập mới tại quick-note-plugin/ cho @odoo/o-spreadsheet v20 với:
- Mục tiêu plugin: Phát hiện các ô bắt đầu bằng "NOTE:", vẽ icon ghi chú ở góc phải ô (iconsOnCellRegistry), bấm vào mở thẻ ghi chú nổi xem nhanh mà không bị kẹt kéo chuột.
- Kiến trúc chuẩn: package.json (ESM/CJS/IIFE/CSS/types), tsconfig.json, scripts/build.mjs (esbuild + globalExternalsPlugin), scripts/build_static.mjs (hỗ trợ static web & file:// offline).
- Đăng ký registry idempotent qua `.replace(...)` kèm hàm `installQuickNotePlugin()` / `uninstallQuickNotePlugin()`.
- Đầy đủ unit test Vitest + JSDOM và trang demo/ chạy được ngay.
- Xác nhận cuối cùng: `npm run typecheck && npm test && npm run build:static` pass 100%.
```

</details>

---

## Prompt 4 — Debug lỗi UI / Sự kiện Chuột / CSS / Build Bundle

```text
Đọc docs/skills/o-spreadsheet-winbox-dev/SKILL.md và 2 file references:
- docs/skills/o-spreadsheet-winbox-dev/references/o-spreadsheet-v20-internals.md
- docs/skills/o-spreadsheet-winbox-dev/references/winbox-internals-and-gotchas.md

Không scan source/ trừ khi thật sự không có trong references.
Triệu chứng lỗi đang gặp: <MÔ TẢ LỖI HOẶC DÁN LOG>
Hãy:
1. Chỉ ra nguyên nhân gốc rễ dựa trên cơ chế Pointer/Drag, Bootstrap CSS, Owl Proxy hoặc IIFE bundling.
2. Đề xuất và thực hiện bản sửa gọn nhất trong winbox-plugin/.
3. Viết thêm regression test trong winbox-plugin/tests/winbox_plugin.test.ts.
4. Chạy `npm run typecheck && npm test && npm run build:static` và báo cáo kết quả thực tế.
```

<details>
<summary><b>Ví dụ thực tế đã điền sẵn (Copy chạy ngay cho Prompt 4)</b></summary>

```text
Đọc docs/skills/o-spreadsheet-winbox-dev/SKILL.md và 2 file references:
- docs/skills/o-spreadsheet-winbox-dev/references/o-spreadsheet-v20-internals.md
- docs/skills/o-spreadsheet-winbox-dev/references/winbox-internals-and-gotchas.md

Không scan source/ trừ khi thật sự không có trong references.
Triệu chứng lỗi đang gặp: Khi chạy dist-static/ trên trang nhúng Bootstrap 5, bấm vào ô công thức =WINBOX(B8, "WinBox Docs (Modal)", 760, 520, "modal") không hiện cửa sổ; sau đó bấm sang link thường B8 cũng không mở được nữa.
Hãy:
1. Chỉ ra nguyên nhân gốc rễ dựa trên cơ chế Pointer/Drag, Bootstrap CSS, Owl Proxy hoặc IIFE bundling.
2. Đề xuất và thực hiện bản sửa gọn nhất trong winbox-plugin/.
3. Viết thêm regression test trong winbox-plugin/tests/winbox_plugin.test.ts.
4. Chạy `npm run typecheck && npm test && npm run build:static` và báo cáo kết quả thực tế.
```

</details>

---

## Cách kích hoạt tự động Skill trong Antigravity / Codex / Claude

Hiện tại các file nằm trong `docs/` để bạn quản lý tập trung. Nếu muốn IDE / Agent **tự động nhận diện** khi mở workspace mà không cần dán Prompt 1:

1. **Tự động nạp Skill trong Antigravity:** Tạo file `.agents/skills.json` ở thư mục gốc repo với nội dung:
   ```json
   {
     "entries": [
       { "path": "docs/skills" }
     ]
   }
   ```
2. **Tự động nạp Rule luôn bật (`always_on`):** Copy `docs/AGENTS.md` ra thư mục gốc repo (`./AGENTS.md`) nếu muốn mọi phiên làm việc tự động đọc quy tắc ngay từ lượt đầu tiên.
