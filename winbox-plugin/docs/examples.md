# Học `@o-spreadsheet/winbox-plugin` qua 6 Ví dụ Thực hành

Tài liệu này được thiết kế như **sổ tay tự học từ cơ bản đến nâng cao**.
- **Phần I (Bài 1 → Bài 3):** Dành cho người mới bắt đầu tích hợp bảng tính lên web, viết công thức `=WINBOX` / `=WINBOX.HTML` và điều khiển cửa sổ từ JavaScript.
- **Phần II (Bài 4 → Bài 6):** Dành cho lập trình viên muốn hiểu sâu kiến trúc `@odoo/o-spreadsheet` v20 + `WinBox.js` để tự viết công thức mới, menu chuột phải, nút tiêu đề và store riêng.

> Tham khảo thêm chi tiết kỹ thuật tại [SPECIFICATION.md](./SPECIFICATION.md), [API_REFERENCE.md](./API_REFERENCE.md) và [USER_AND_INTEGRATION_GUIDE.md](./USER_AND_INTEGRATION_GUIDE.md).

---

## Phần I — Học Tích hợp & Sử dụng Plugin

### Bài 1: Nhúng Bảng tính + WinBox vào trang Web Tĩnh bằng JS Module (Không cần Node.js)

Mục tiêu: Tạo một trang web tĩnh dùng **JS Module chuẩn (`<script type="importmap">` + `<script type="module">`)** gồm 2 file (`index.html` và `app.js`), mở qua Nginx / GitHub Pages / Live Server là chạy ngay, không cần bundler hay biến toàn cục `window`.

#### File 1: `index.html`

```html
<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <title>Học o-spreadsheet + WinBox (JS Module)</title>
    <!-- 1. CSS nền & CSS của plugin (đặt winbox-plugin.css SAU bootstrap và o_spreadsheet.css) -->
    <link rel="stylesheet" href="./vendor/bootstrap.min.css" />
    <link rel="stylesheet" href="./vendor/o_spreadsheet.css" />
    <link rel="stylesheet" href="./vendor/material_symbols_outlined.css" />
    <link rel="stylesheet" href="./vendor/winbox-plugin.css" />
    <style>
      html, body, #app { width: 100%; height: 100%; margin: 0; overflow: hidden; }
    </style>

    <!-- 2. Khai báo Import Map trỏ tới các ES Module tách rời -->
    <script type="importmap">
      {
        "imports": {
          "@odoo/owl": "./vendor/owl.es.js",
          "@odoo/o-spreadsheet": "./vendor/o_spreadsheet.esm.js",
          "winbox": "./vendor/winbox.esm.js",
          "@o-spreadsheet/winbox-plugin": "./vendor/winbox-plugin.esm.js"
        }
      }
    </script>
  </head>
  <body>
    <div id="app"></div>
    <!-- 3. Chỉ cần 1 thẻ script type="module" duy nhất -->
    <script type="module" src="./app.js"></script>
  </body>
</html>
```

#### File 2: `app.js`

```js
import { xml, whenReady, markRaw } from "@odoo/owl";
import { Spreadsheet, Model, helpers, compatibility } from "@odoo/o-spreadsheet";
import { installWinBoxPlugin } from "@o-spreadsheet/winbox-plugin";
import templates from "./vendor/o_spreadsheet_templates.js";

const { Component, App } = compatibility;

// Bước 1: Kích hoạt plugin TRƯỚC khi tạo Model/Spreadsheet
installWinBoxPlugin({
  interceptWebLinks: true,
  reuseWindowByUrl: true,
  showCellIcon: "all",
  defaultWidth: 820,
  defaultHeight: 540,
  constrainToSheet: true,
});

// Bước 2: Chuẩn bị dữ liệu mẫu cho bảng tính
const INITIAL_DATA = {
  // ⚠️ QUAN TRỌNG: Dùng helpers.createEmptyWorkbookData().version, KHÔNG ghi version: 20
  version: helpers.createEmptyWorkbookData().version,
  sheets: [
    {
      id: "sheet1",
      name: "Thực hành Bài 1",
      cells: {
        A1: "Doanh thu tháng",
        B1: "185000",
        A2: "Mở trang chủ WinBox",
        B2: '=WINBOX("https://nextapps-de.github.io/winbox/", "Xem WinBox Docs", 800, 520)',
        A3: "Thẻ KPI động",
        B3: "=WINBOX.HTML(\"<div style='padding:20px'><h3>Doanh thu: $\" & TEXT(B1, \"#,##0\") & \"</h3></div>\", \"Xem KPI\", 420, 220)",
      },
    },
  ],
};

// Bước 3: Tạo Root Component bằng Owl 3
class MySheetApp extends Component {
  setup() {
    // ⚠️ Dùng markRaw() để Owl không bọc Proxy sâu vào toàn bộ Model gây chậm bảng tính
    this.model = markRaw(new Model(INITIAL_DATA));
  }
}

MySheetApp.template = xml`<div class="w-100 h-100"><Spreadsheet model="this.model"/></div>`;
MySheetApp.components = { Spreadsheet };
MySheetApp.props = {};

// Bước 4: Mount ứng dụng (không cần fetch XML vì đã import sẵn từ o_spreadsheet_templates.js)
whenReady(() => {
  const app = new App({ templates });
  app.createRoot(MySheetApp).mount(document.getElementById("app"));
});
```

#### Giải thích 3 điểm quan trọng khi dùng Web Tĩnh + JS Module
1. **Vì sao có cả `winbox.esm.js` lẫn `winbox-plugin.esm.js` trong `importmap`?**
   `winbox-plugin.esm.js` tách rời thư viện `winbox` qua `import WinBox from "winbox"` — giúp bạn dễ nâng cấp `WinBox` riêng mà không làm phình file plugin.
2. **Vì sao dùng `version: helpers.createEmptyWorkbookData().version` mà không ghi `version: 20`?**
   Trong `o-spreadsheet` v20, truyền số nguyên `20` sẽ kích hoạt migration cũ (`20 -> "18.0.2"`) và xóa sạch các ô văn bản khi nạp sheet!
3. **Vì sao dùng `markRaw(new Model(...))`?**
   `Model` tự quản lý cơ chế thông báo thay đổi riêng. Bọc `markRaw` ngăn Owl biến mọi ô dữ liệu bên trong `Model` thành Proxy phản ứng dư thừa.

---

### Bài 2: 6 Bài tập Công thức Thực chiến (`=WINBOX` & `=WINBOX.HTML`)

Bạn có thể gõ trực tiếp các công thức sau vào bất kỳ ô nào trên trang demo (`npm run demo` hoặc `dist-static/index.html`):

| STT | Mục đích thực tế | Công thức mẫu (Copy gõ vào ô) | Kết quả đạt được |
| --- | --- | --- | --- |
| **1** | **Chia đôi màn hình** (bên trái nhập liệu, bên phải đọc tài liệu) | `=WINBOX("https://en.m.wikipedia.org/wiki/VisiCalc", "Tài liệu tham khảo", 600, 500, "split-right")` | Cửa sổ ghim gọn nửa bên phải vùng bảng tính. |
| **2** | **Hộp thoại tập trung (Modal)** buộc xem trước khi làm tiếp | `=WINBOX("https://nextapps-de.github.io/winbox/", "Hướng dẫn (Modal)", 760, 520, "modal")` | Hiện giữa màn hình kèm lớp nền mờ khóa bảng tính phía sau. |
| **3** | **Mở nhiều cửa sổ song song + đổi màu tiêu đề** | `=WINBOX("https://example.com", "Cửa sổ So sánh", 500, 400, "new bg=#0f766e")` | Mỗi lần bấm tạo thêm cửa sổ mới (không tái sử dụng cửa sổ cũ) với thanh tiêu đề màu xanh ngọc. |
| **4** | **Tra cứu động nối chuỗi từ ô khác** | Ô `B5` nhập `Spreadsheet`; Ô `C5` nhập: `=HYPERLINK("https://en.m.wikipedia.org/wiki/" & B5, "Tra Wikipedia: " & B5)` | Đổi chữ ở `B5` là link ở `C5` tự cập nhật và mở thẳng trong WinBox. |
| **5** | **Render HTML động từ số liệu đang tính** | Ô `B14` tính `=SUM(B11:B13)`; Ô `C14` nhập: `=WINBOX.HTML("<div style='padding:16px'><h3>Tổng: $" & TEXT(B14,"#,##0") & "</h3></div>", "Thẻ KPI", 420, 240)` | Số ở `B11:B13` đổi → bấm lại vào `C14` là thấy báo cáo HTML cập nhật tức thì. |
| **6** | **Cảnh báo màu sắc theo điều kiện `IF`** | `=WINBOX.HTML("<h2 style='padding:20px;color:" & IF(B14<100000,"red","green") & "'>" & IF(B14<100000,"Cần bổ sung!","Đạt chỉ tiêu!") & "</h2>", "Trạng thái KPI", 380, 200)` | Tùy giá trị `B14` mà thẻ HTML hiện chữ đỏ hoặc xanh lá! |

> **Mẹo nhỏ khi viết HTML trong `=WINBOX.HTML`:** Thuộc tính HTML bên trong chuỗi công thức nên dùng dấu nháy đơn `'...'` (như `style='padding:20px'`) để đỡ phải gõ escape `\"` liên tục.

---

### Bài 3: Điều khiển WinBox bằng Code JavaScript (`WinBoxStore` & `WinBoxUIPlugin`)

Trong ứng dụng thực tế, đôi khi bạn muốn bấm một nút ngoài giao diện (hoặc từ menu) để mở/đóng/sắp xếp cửa sổ bằng code.

#### 3.1 Kiểm tra thông tin WinBox gắn trên một ô qua `model.getters`

```ts
// Kiểm tra plugin đã cài chưa
const installed = model.getters.isWinBoxPluginInstalled(); // true

// Lấy thông số WinBox phân tích được từ ô C8 (sheet hiện tại)
const sheetId = model.getters.getActiveSheetId();
const info = model.getters.getCellWinBoxOptions({ sheetId, col: 2, row: 7 });

console.log(info);
// Ví dụ kết quả:
// {
//   url: "https://nextapps-de.github.io/winbox/",
//   title: "WinBox Docs (Modal)",
//   width: 760,
//   height: 520,
//   modal: true,
//   sourceCell: { sheetId: "sheet1", col: 2, row: 7 }
// }
```

#### 3.2 Mở & sắp xếp nhiều cửa sổ từ `WinBoxStore` (bên trong menu / component có `env`)

```ts
import { WinBoxStore } from "@o-spreadsheet/winbox-plugin";

function openComparisonWorkspace(env: SpreadsheetChildEnv) {
  const winBoxStore = env.getStore(WinBoxStore);

  // Mở 2 cửa sổ so sánh cạnh nhau
  winBoxStore.openWindow({
    title: "Bản đồ Hà Nội",
    url: "https://www.openstreetmap.org/export/embed.html?bbox=105.75%2C20.98%2C105.90%2C21.08&layer=mapnik",
    reuse: false,
  });

  winBoxStore.openWindow({
    title: "Tóm tắt nhanh",
    html: "<div style='padding:16px'><h3>Ghi chú đối chiếu</h3><p>Kiểm tra vùng giao hàng.</p></div>",
    reuse: false,
  });

  // Tự động chia lưới đều 2 cửa sổ vừa mở trong phạm vi bảng tính
  winBoxStore.tileWindows();
}
```

Các hành động tiện ích khác trên `winBoxStore`:
- `winBoxStore.cascadeWindows()` — xếp chồng bậc thang.
- `winBoxStore.minimizeAll()` / `winBoxStore.restoreAll()` — thu nhỏ / phục hồi tất cả.
- `winBoxStore.closeAll()` — đóng toàn bộ cửa sổ đang mở.

---

## Phần II — Học Tự viết Code Mở rộng Plugin (`@odoo/o-spreadsheet` v20)

Phần này giúp bạn hiểu rõ cách plugin hoạt động bên trong `winbox-plugin/src/` để có thể tự thêm tính năng hoặc viết plugin mới của riêng mình.

### Bài 4: Tự thêm một Công thức Mới (`=WINBOX.YOUTUBE(...)`)

#### Hiểu luồng dữ liệu từ lúc gõ công thức đến khi bật cửa sổ
```text
Người dùng gõ =WINBOX.YOUTUBE("dQw4w9WgXcQ", "Video (HD)")
  │
  ▼  1. functionRegistry chạy hàm compute(video, title, ...)
Trả về Markdown Link: "[Video (HD)](winbox://open?url=...&title=Video%20%28HD%29)"
  │
  ▼  2. Khi người dùng bấm link hoặc icon ô
urlRegistry khớp "winbox://" (sequence: -10, chạy trước link web thường)
  │
  ▼  3. Gọi env.getStore(WinBoxStore).openFromUrl(url)
Mở cửa sổ WinBox tải iframe https://www.youtube.com/embed/dQw4w9WgXcQ
```

#### Code mẫu (So sánh ❌ Sai vs ✅ Đúng)

```ts
import { AddFunctionDescription, Arg, FunctionResultObject, Maybe, helpers, isMatrix, links } from "@odoo/o-spreadsheet";
import { buildWinBoxUrl, sanitizeLinkLabel } from "./url_scheme";

function asScalar(argVal: Arg): Maybe<FunctionResultObject> {
  return isMatrix(argVal) ? argVal[0]?.[0] : argVal;
}

export const WINBOX_YOUTUBE_FUNCTION = {
  description: "Mở video YouTube nhúng trong cửa sổ nổi WinBox.",
  args: [
    helpers.arg("video_id_or_url (string)", "ID video hoặc link YouTube."),
    helpers.arg("title (string, optional)", "Tiêu đề hiển thị trên ô và cửa sổ."),
  ],
  // ✅ ĐÚNG: Kiểu tham số của compute là Arg (vì có thể là ô đơn hoặc vùng Matrix)
  // ❌ SAI:   compute(video: Maybe<FunctionResultObject>) -> Lỗi TypeScript!
  compute(video: Arg, title: Arg): FunctionResultObject {
    const raw = helpers.toString(asScalar(video)).trim();
    const scalarTitle = asScalar(title);
    const rawTitle = scalarTitle ? helpers.toString(scalarTitle).trim() : "";
    if (!raw) return { value: rawTitle };

    const match = raw.match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{6,})/);
    const videoId = match?.[1] ?? raw;
    const label = sanitizeLinkLabel(rawTitle || `YouTube: ${videoId}`);

    // ✅ ĐÚNG: Dùng buildWinBoxUrl() để mã hóa '(' -> '%28' và ')' -> '%29'
    // ❌ SAI:   Tự ghép `[${label}](winbox://open?title=Video (HD))` -> Vỡ parser MARKDOWN_LINK_REGEX!
    const href = buildWinBoxUrl({
      url: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`,
      title: label,
      width: 720,
      height: 440,
    });

    return { value: links.markdownLink(label, href) };
  },
  isExported: false,
} satisfies AddFunctionDescription;
```

Đăng ký vào registry bằng `.replace()` (để gọi `installWinBoxPlugin()` nhiều lần không báo lỗi trùng key):

```ts
registries.functionRegistry.replace("WINBOX.YOUTUBE", WINBOX_YOUTUBE_FUNCTION);
// Và nhớ xóa khi uninstallWinBoxPlugin():
registries.functionRegistry.remove("WINBOX.YOUTUBE");
```

---

### Bài 5: Tự thêm Menu Chuột phải trên Ô — *"Xem Chi tiết Dòng (Row Inspector)"*

Mục tiêu: Khi bảng tính có nhiều cột (ví dụ cột A..Z), bấm chuột phải vào 1 ô bất kỳ → chọn **Inspect Row in WinBox** → mở thẻ HTML bên phải hiển thị toàn bộ tên cột (dòng 1) và giá trị của dòng đang chọn theo chiều dọc cho dễ đọc!

```ts
import { registries } from "@odoo/o-spreadsheet";
import { WinBoxStore } from "./winbox_store";

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

registries.cellMenuRegistry.replace("winbox_inspect_row", {
  name: "Inspect Row in WinBox",
  sequence: 155,
  isReadonlyAllowed: true,
  isEnabledOnLockedSheet: true,
  execute: (env) => {
    const pos = env.model.getters.getActivePosition();
    const sheetId = pos.sheetId;
    const row = pos.row;
    const colCount = Math.min(12, env.model.getters.getNumberCols(sheetId));

    const rowsHtml: string[] = [];
    for (let col = 0; col < colCount; col++) {
      const headerCell = env.model.getters.getEvaluatedCell({ sheetId, col, row: 0 });
      const valueCell = env.model.getters.getEvaluatedCell({ sheetId, col, row });
      const label = headerCell.formattedValue || `Col ${col + 1}`;
      const val = valueCell.formattedValue || "—";
      if (headerCell.formattedValue || valueCell.formattedValue) {
        rowsHtml.push(
          `<tr><th style='text-align:left;padding:6px;border-bottom:1px solid #e2e8f0'>${escapeHtml(label)}</th>` +
            `<td style='padding:6px;border-bottom:1px solid #e2e8f0'>${escapeHtml(val)}</td></tr>`
        );
      }
    }

    const html = `<div style='font-family:system-ui;padding:16px'>
      <h3 style='margin-top:0'>Chi tiết dòng #${row + 1}</h3>
      <table style='width:100%;border-collapse:collapse'>${rowsHtml.join("")}</table>
    </div>`;

    env.getStore(WinBoxStore).openWindow({
      title: `Row #${row + 1}`,
      html,
      width: 420,
      height: 480,
      split: "right",
    });
  },
});
```

**Bạn học được gì từ bài này?**
- `cellMenuRegistry.replace(key, ActionSpec)` tự động đưa mục mới vào menu chuột phải của lưới.
- `env.model.getters.getActivePosition()` lấy tọa độ `{ sheetId, col, row }` (chỉ số bắt đầu từ `0`, nên dòng 1 có `row: 0`).
- `cell.formattedValue` là chuỗi đã format sẵn (tiền tệ, ngày tháng, phần trăm) thay vì giá trị thô.

---

### Bài 6: Tự thêm Nút trên Thanh Tiêu đề WinBox & Tổng kết 5 Bẫy Cần Tránh

Khi thêm một nút bấm vào thanh tiêu đề WinBox (ví dụ nút **Làm mờ 50%**) hoặc icon bấm trực tiếp trên ô, bạn cần tuân thủ **3 nguyên tắc sống còn**:

```ts
// 1. Store mutator (WinBoxStore) PHẢI trả về void (chuẩn CQS)
mutators = ["toggleDimWindow"] as const;

toggleDimWindow(id: string): void {
  const managed = this.state.windows.find((w) => w.id === id);
  const instance = this.instances.get(id);
  if (!managed || !instance) return;

  managed.dimmed = !managed.dimmed;
  // 2. Dùng instance.window || instance.dom (tránh crash với winbox.bundle.min.js)
  const rootEl = instance.window || instance.dom;
  rootEl?.classList.toggle("wb-os-dimmed", managed.dimmed);
}

// 3. Khi gắn nút vào thanh tiêu đề WinBox, LUÔN chặn nổi bọt để tránh kích hoạt kéo cửa sổ (.wb-drag)
instance.addControl({
  index: 0,
  class: "wb-ctrl-dim",
  click: (event) => {
    event.stopPropagation();
    event.preventDefault();
    this.toggleDimWindow(managed.id);
  },
});
```

#### Bảng tổng kết 5 lỗi người mới hay vướng nhất

| Triệu chứng gặp phải | Nguyên nhân gốc rễ | Cách sửa đúng |
| --- | --- | --- |
| Gọi method trong `mutators` nhưng kết quả trả về luôn là `undefined` | `o-spreadsheet` bọc mọi mutator bằng `proxifyStoreMutation` | Cho mutator trả về `void`; đọc dữ liệu qua `get ...()` hoặc `owl.proxy` state |
| Mở bằng `iconsOnCellRegistry` xong chuột bị dính bôi đen các ô trên lưới | `iconsOnCellRegistry.onClick` chạy ngay ở `pointerdown` trùng lúc `startDnd()` | Bọc lệnh mở cửa sổ trong `runAfterPointerRelease(() => ...)` (`src/pointer_guard.ts`) |
| `=WINBOX(..., "modal")` chạy OK lúc dev nhưng ẩn mất khi nhúng chung Bootstrap 5 | Bootstrap CSS định nghĩa `.modal { display: none }` | Ghi đè `.winbox.modal:not(.hide) { display: block !important; }` và không đặt `overflow: hidden` trên `.winbox` |
| Bản `dist-static/` báo lỗi `Cannot read properties of undefined (reading 'querySelector')` | `winbox.bundle.min.js` đổi tên `instance.dom` thành `instance.g` | Luôn truy cập DOM gốc qua `instance.window || instance.dom` |
| Sheet mẫu trống trơn mất hết ô chuỗi khi mới khởi tạo | Truyền `version: 20` (số nguyên) kích hoạt migration cũ | Dùng `helpers.createEmptyWorkbookData().version` |
