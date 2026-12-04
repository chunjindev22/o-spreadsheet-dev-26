# Ví dụ 1: Thêm công thức tùy chỉnh `=WINBOX.YOUTUBE(...)`

Ví dụ này minh họa cách mở rộng `@o-spreadsheet/winbox-plugin` bằng một công thức bảng tính mới cho phép người dùng dán ID hoặc link YouTube vào ô, bấm vào ô là mở ngay video nhúng trong cửa sổ nổi WinBox.

---

## 1. Bài toán thực tế (Góc nhìn người dùng)

Người dùng gõ vào ô `C10`:

```excel
=WINBOX.YOUTUBE("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "Video Hướng Dẫn (HD)", 720, 440)
```

hoặc ngắn gọn chỉ dùng ID video:

```excel
=WINBOX.YOUTUBE("dQw4w9WgXcQ")
```

**Kỳ vọng:**
1. Ô `C10` hiển thị chữ link **`Video Hướng Dẫn (HD)`** kèm biểu tượng cửa sổ WinBox ở góc phải ô.
2. Khi bấm vào link (hoặc icon trên ô), WinBox mở cửa sổ `720×440` tải URL nhúng `https://www.youtube.com/embed/dQw4w9WgXcQ`.
3. Nếu người dùng xóa plugin (`uninstallWinBoxPlugin()`), hàm `WINBOX.YOUTUBE` cũng phải biến mất sạch khỏi `functionRegistry`.

---

## 2. So sánh nhanh: ❌ Cách viết hay sai vs ✅ Cách viết đúng chuẩn v20

| Lỗi thường gặp | ❌ Code sai (Sẽ lỗi TS hoặc vỡ link) | ✅ Code đúng chuẩn (`o-spreadsheet` v20) |
| --- | --- | --- |
| **1. Kiểu tham số trong `compute`** | `compute(video: Maybe<FunctionResultObject>)` → **Lỗi TypeScript** vì `ScalarComputeFunction` nhận `Arg` (có thể là `Matrix`). | `compute(video: Arg)` rồi bóc giá trị qua `asScalar(video)`. |
| **2. Ghép chuỗi Markdown thủ công** | `` `[${title}](winbox://open?url=${url}&title=${title})` `` → **Vỡ parser link** khi `title` có dấu `(` `)` như `"Video Hướng Dẫn (HD)"` hoặc dấu `[` `]`. | Làm sạch nhãn bằng `sanitizeLinkLabel(...)`, tạo URL qua `buildWinBoxUrl(...)` (tự escape `(` → `%28`, `)` → `%29`), rồi gọi `links.markdownLink(label, href)`. |
| **3. Chưa xử lý chuỗi rỗng / tham số tùy chọn** | `title.value.trim()` → **Crash** nếu người dùng bỏ trống tham số thứ 2 (`=WINBOX.YOUTUBE("dQw4w9WgXcQ")`). | Kiểm tra `const scalarTitle = asScalar(title)` trước khi gọi `helpers.toString(scalarTitle)`. |

---

## 3. Code mẫu đầy đủ (Copy dùng được ngay)

### Bước A: Thêm định nghĩa hàm vào `winbox-plugin/src/functions.ts`

```ts
// File: winbox-plugin/src/functions.ts

function extractYoutubeId(rawInput: string): string {
  const trimmed = rawInput.trim();
  // Hỗ trợ cả link youtu.be/ID, youtube.com/watch?v=ID, /embed/ID hoặc ID thuần
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,})/
  );
  if (match?.[1]) {
    return match[1];
  }
  return trimmed;
}

export const WINBOX_YOUTUBE_FUNCTION = {
  description: "Tạo link ô mở video YouTube nhúng trong cửa sổ nổi WinBox.",
  args: [
    helpers.arg("video_id_or_url (string)", "ID video YouTube hoặc đường dẫn đầy đủ."),
    helpers.arg("title (string, optional)", "Tiêu đề cửa sổ và chữ hiển thị trên ô."),
    helpers.arg("width (string, optional)", "Chiều rộng cửa sổ (px hoặc %). Mặc định 720."),
    helpers.arg("height (string, optional)", "Chiều cao cửa sổ (px hoặc %). Mặc định 440."),
  ],
  compute: function (
    video: Arg,
    title: Arg,
    width: Arg,
    height: Arg
  ): FunctionResultObject {
    const rawVideo = helpers.toString(asScalar(video)).trim();
    const scalarTitle = asScalar(title);
    const rawTitle = scalarTitle ? helpers.toString(scalarTitle).trim() : "";

    if (!rawVideo) {
      return { value: rawTitle };
    }

    const videoId = extractYoutubeId(rawVideo);
    const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`;
    const parsedWidth = parseOptionalDimension(width) ?? 720;
    const parsedHeight = parseOptionalDimension(height) ?? 440;

    // Bắt buộc sanitize nhãn để loại bỏ [, ], \n khỏi markdownLink
    const displayLabel = sanitizeLinkLabel(rawTitle || `YouTube: ${videoId}`);

    // buildWinBoxUrl tự mã hóa ( -> %28 và ) -> %29 để khớp MARKDOWN_LINK_REGEX
    const winboxUrl = buildWinBoxUrl({
      url: embedUrl,
      title: displayLabel,
      width: parsedWidth,
      height: parsedHeight,
    });

    return { value: links.markdownLink(displayLabel, winboxUrl) };
  },
  isExported: false,
} satisfies AddFunctionDescription;
```

### Bước B: Đăng ký và gỡ bỏ idempotent trong `winbox-plugin/src/menus_and_icons.ts`

```ts
// File: winbox-plugin/src/menus_and_icons.ts
import { WINBOX_FUNCTION, WINBOX_HTML_FUNCTION, WINBOX_YOUTUBE_FUNCTION } from "./functions";

const REGISTRY_KEYS = {
  // ...các key hiện có
  funcWinBoxYoutube: "WINBOX.YOUTUBE",
} as const;

export function installWinBoxPlugin(options: WinBoxPluginOptions = {}): void {
  // ...
  // Luôn dùng .replace() để gọi install nhiều lần không bị lỗi trùng key
  registries.functionRegistry.replace(REGISTRY_KEYS.funcWinBoxYoutube, WINBOX_YOUTUBE_FUNCTION);
}

export function uninstallWinBoxPlugin(): void {
  // ...
  registries.functionRegistry.remove(REGISTRY_KEYS.funcWinBoxYoutube);
}
```

---

## 4. Viết Unit Test kiểm chứng (`winbox-plugin/tests/winbox_plugin.test.ts`)

```ts
it("evaluates =WINBOX.YOUTUBE() with parentheses in title and opens embed URL", () => {
  const { model } = createTestModel();

  model.dispatch("UPDATE_CELL", {
    sheetId: model.getters.getActiveSheetId(),
    col: 2,
    row: 9,
    content: '=WINBOX.YOUTUBE("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "Video Hướng Dẫn (HD)", 720, 440)',
  });

  const cell = model.getters.getEvaluatedCell({
    sheetId: model.getters.getActiveSheetId(),
    col: 2,
    row: 9,
  });

  // 1. Nhãn vẫn hiển thị đúng có ngoặc đơn mà không vỡ link
  expect(cell.link?.label).toBe("Video Hướng Dẫn (HD)");
  expect(cell.link?.url).toContain("winbox://open?");
  expect(cell.link?.url).toContain("%28HD%29");

  // 2. Mở qua WinBoxStore tạo đúng iframe embed
  const store = model.config.external.getStore?.(WinBoxStore);
  store?.openFromUrl(cell.link!.url);
  expect(MockWinBox.instances.at(-1)?.options.url).toBe(
    "https://www.youtube.com/embed/dQw4w9WgXcQ"
  );
});
```
