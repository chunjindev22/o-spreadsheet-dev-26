# Ví dụ 3: Quy trình giao việc cho AI Agent & Skeleton tạo Plugin mới từ đầu

Tài liệu này giúp bạn hình dung rõ:
1. **Cách viết câu lệnh (prompt)** để AI Agent làm việc chính xác ngay lượt đầu tiên.
2. **Cách AI Agent sử dụng bộ Skill** để tránh scan hàng trăm file trong `source/` và `winbox/`.
3. **Khung code tối thiểu (~65 dòng)** để tạo một plugin hoàn toàn mới cho `@odoo/o-spreadsheet` v20.

---

## Tình huống A: Giao việc thêm tính năng mới bằng Prompt 2

### Bạn gõ cho Agent:

> Đọc `docs/AGENTS.md` và `docs/skills/o-spreadsheet-winbox-dev/SKILL.md` (không cần đọc lại `source/` hay `winbox/`).
>
> Yêu cầu tính năng mới trong `winbox-plugin/`:
> - Mô tả tính năng: Thêm công thức `=WINBOX.YOUTUBE(video_id_or_url, [title], [width], [height])` để mở video YouTube trong WinBox.
> - Yêu cầu lưu trạng thái: Transient (`WinBoxStore`), không lưu vào JSON bảng tính.
> - Phạm vi ảnh hưởng:
>   1. Cập nhật code trong `winbox-plugin/src/`.
>   2. Viết test trong `winbox-plugin/tests/winbox_plugin.test.ts`.
>   3. Chạy kiểm tra cuối: `npm run typecheck && npm test && npm run build:static`.

### Agent làm gì phía sau? (Mất ~10 giây thay vì vài phút scan repo)

```text
[Bước 1] Agent đọc docs/AGENTS.md + SKILL.md
         -> Biết ngay: compute nhận `Arg` (không phải `Maybe<FunctionResultObject>`),
            link có dấu `(` `)` phải qua `buildWinBoxUrl()`.
[Bước 2] Agent mở đúng 2 file tham chiếu:
         - docs/skills/o-spreadsheet-winbox-dev/references/winbox-plugin-map.md
         - winbox-plugin/src/functions.ts
[Bước 3] Agent sửa thẳng `src/functions.ts`, `src/menus_and_icons.ts`, `tests/winbox_plugin.test.ts`.
[Bước 4] Agent chạy `npm run typecheck && npm test && npm run build:static` và báo kết quả thật.
```

---

## Tình huống B: Giao việc bắt bệnh lỗi chuột / CSS bằng Prompt 4

### Bạn gõ cho Agent:

> Đọc `docs/skills/o-spreadsheet-winbox-dev/SKILL.md` và 2 file trong `references/` (`o-spreadsheet-v20-internals.md`, `winbox-internals-and-gotchas.md`).
>
> Triệu chứng lỗi đang gặp: "Tôi vừa thêm một nút icon mới trên ô lưới; mỗi lần bấm vào mở popup WinBox xong thì con trỏ chuột trên bảng tính cứ bị dính trạng thái kéo bôi đen vùng chọn!"

### Agent tra bảng trong `references/` và chẩn đoán ngay:

1. **Nguyên nhân gốc rễ (đã ghi sẵn trong `o-spreadsheet-v20-internals.md`):**
   - `GridOverlay` của `@odoo/o-spreadsheet` gọi `iconsOnCellRegistry` `onClick` ngay tại sự kiện **`pointerdown`**, cùng lúc `Grid.onCellClicked` đã khởi động `startDnd()`.
   - Khi popup WinBox (hoặc `<iframe>`) mở lên đè bên dưới con trỏ trước khi nhả chuột, sự kiện `pointerup` bị nuốt mất → `startDnd()` không bao giờ kết thúc!
2. **Cách sửa 2 dòng chuẩn xác:**
   ```ts
   // ❌ Sai: gọi thẳng openWindow ngay trong onClick (đang ở pointerdown)
   onClick: (pos, env) => {
     openCellInWinBox(env, pos);
   }

   // ✅ Đúng: bọc bằng runAfterPointerRelease từ src/pointer_guard.ts
   onClick: (pos, env) => {
     runAfterPointerRelease(() => {
       openCellInWinBox(env, pos);
     });
   }
   ```

---

## Tình huống C: Skeleton ~65 dòng cho một Plugin `@odoo/o-spreadsheet` v20 hoàn toàn mới

Nếu bạn muốn dùng **Prompt 3** để tạo hẳn một package plugin mới (ví dụ `quick-note-plugin/` bấm icon trên ô để hiện thông báo toast hoặc drawer ghi chú), đây là toàn bộ khung chuẩn v20 cần có:

```ts
import { registries, stores, CellPosition } from "@odoo/o-spreadsheet";
import { proxy } from "@odoo/owl";

// 1. Suy diễn kiểu SpreadsheetChildEnv (v20 không export trực tiếp)
type SpreadsheetChildEnv = Parameters<
  NonNullable<Parameters<typeof registries.topbarMenuRegistry.add>[1]["execute"]>
>[0];

// 2. Store quản lý trạng thái UI tạm thời (tuân thủ CQS: mutator trả về void)
export class QuickNoteStore extends stores.SpreadsheetStore {
  mutators = ["showNote", "clearNote"] as const;

  private state = proxy<{ activeText: string | null }>({ activeText: null });

  get activeText(): string | null {
    return this.state.activeText;
  }

  showNote(text: string): void {
    this.state.activeText = text;
  }

  clearNote(): void {
    this.state.activeText = null;
  }
}

// 3. Trì hoãn mở UI đến khi nhả chuột nếu kích hoạt từ iconsOnCellRegistry
function runAfterPointerUp(fn: () => void): void {
  if (typeof window === "undefined") return fn();
  const handler = () => {
    window.removeEventListener("pointerup", handler, true);
    setTimeout(fn, 0);
  };
  window.addEventListener("pointerup", handler, true);
}

// 4. Đăng ký & gỡ bỏ idempotent bằng .replace() / .remove()
const KEYS = {
  store: "quick_note_store",
  cellIcon: "quick_note_cell_icon",
  topbarMenu: "quick_note_menu",
} as const;

export function installQuickNotePlugin(): void {
  stores.globalStores.replace(KEYS.store, QuickNoteStore);

  registries.iconsOnCellRegistry.replace(KEYS.cellIcon, (getters, pos: CellPosition) => {
    const cell = getters.getEvaluatedCell(pos);
    const text = typeof cell.value === "string" ? cell.value : "";
    if (!text.startsWith("NOTE:")) return undefined;
    return {
      type: "quick_note_icon",
      position: pos,
      horizontalAlign: "right",
      size: 16,
      margin: 4,
      priority: 6,
      svg: {
        name: "quick_note_icon",
        width: 16,
        height: 16,
        paths: [{ path: "M3 3h10v10H3z", fillColor: "#2563eb" }],
      },
      onClick: (_cellPos: CellPosition, env: SpreadsheetChildEnv) => {
        runAfterPointerUp(() => env.getStore(QuickNoteStore).showNote(text.slice(5).trim()));
      },
    };
  });

  registries.topbarMenuRegistry.replace(KEYS.topbarMenu, {
    name: "Quick Note",
    sequence: 90,
    isReadonlyAllowed: true,
    execute: (env) => env.getStore(QuickNoteStore).clearNote(),
  });
}

export function uninstallQuickNotePlugin(): void {
  stores.globalStores.remove(KEYS.store);
  registries.iconsOnCellRegistry.remove(KEYS.cellIcon);
  registries.topbarMenuRegistry.remove(KEYS.topbarMenu);
}
```
