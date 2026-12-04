# Hướng dẫn Tích hợp & Sử dụng Công thức

> **Mới bắt đầu?** Xem nhanh tài liệu tự học từng bước qua 6 bài tập thực tế tại [examples.md](./examples.md).

## 1. Cài đặt & Tích hợp

### 1.1 Dự án ESM / Bundler (Vite, Webpack, Rollup)

```ts
import { Model, Spreadsheet } from "@odoo/o-spreadsheet";
import { installWinBoxPlugin } from "@o-spreadsheet/winbox-plugin";
import "@o-spreadsheet/winbox-plugin/style.css";

installWinBoxPlugin({
  interceptWebLinks: true,
  reuseWindowByUrl: true,
  showCellIcon: "all",
  defaultWidth: 860,
  defaultHeight: 560,
  constrainToSheet: true,
});
```

### 1.2 Web Tĩnh + JS Module thuần (`<script type="importmap">` + `<script type="module">`) — Khuyên dùng

Plugin cung cấp sẵn 2 file ES Module tách rời cho trình duyệt (`dist/winbox.esm.js` và `dist/winbox-plugin.esm.js`) để dùng trực tiếp trên mọi static host (Nginx, Apache, GitHub Pages, Cloudflare Pages, Amazon S3, IIS, VS Code Live Server, `python -m http.server`) mà **không cần Node.js hay bundler**, không làm bẩn biến toàn cục `window`.

#### Cách A — Đóng gói thư mục static ES Module độc lập (`dist-static/`)

Chạy lệnh sau trên máy build một lần:

```bash
npm run build:static
```

Script [scripts/build_static.mjs](../scripts/build_static.mjs) sẽ tạo thư mục `dist-static/` tự chứa đầy đủ tài nguyên (không cần `node_modules`):

```text
dist-static/
├── index.html                  # Khai báo importmap + <script type="module" src="./app.js">
├── app.js                      # Pure ES Module (import trực tiếp từ @odoo/owl, @odoo/o-spreadsheet, ...)
├── demo_data.js                # Dữ liệu sheet mẫu (ES Module)
└── vendor/
    ├── bootstrap.min.css
    ├── material_symbols_outlined.css
    ├── material_symbols_outlined_subset.woff2
    ├── o_spreadsheet.css
    ├── o_spreadsheet.esm.js
    ├── o_spreadsheet_templates.js   # export default "<templates>..." (đuôi .js chuẩn mọi static host)
    ├── owl.es.js
    ├── winbox.esm.js                # WinBox 0.2.82 tách riêng dạng ES Module (~10 KB)
    ├── winbox-plugin.css
    └── winbox-plugin.esm.js         # Plugin dạng ES Module (~27 KB, import "winbox" rời bên ngoài)
```

Chỉ cần copy nguyên thư mục `dist-static/` lên Nginx / Apache / GitHub Pages / S3 / IIS. Tất cả file JS đều dùng đuôi `.js` tiêu chuẩn nên không cần cấu hình MIME `.mjs` hay `.xml` riêng:

```nginx
location / {
    root /var/www/o-spreadsheet-winbox;
    index index.html;
    types {
        text/html html;
        text/css css;
        application/javascript js;
        font/woff2 woff2;
    }
}
```

#### Cách B — Tự nhúng vào trang Web Tĩnh bằng `<script type="importmap">`

```html
<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <link rel="stylesheet" href="./vendor/bootstrap.min.css" />
    <link rel="stylesheet" href="./vendor/o_spreadsheet.css" />
    <link rel="stylesheet" href="./vendor/material_symbols_outlined.css" />
    <link rel="stylesheet" href="./vendor/winbox-plugin.css" />
    <style>html, body, #app { width: 100%; height: 100%; margin: 0; overflow: hidden; }</style>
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
    <script type="module" src="./app.js"></script>
  </body>
</html>
```

Trong `app.js` (JS Module thuần):

```js
import { xml, whenReady, markRaw } from "@odoo/owl";
import { Spreadsheet, Model, helpers, compatibility } from "@odoo/o-spreadsheet";
import { installWinBoxPlugin } from "@o-spreadsheet/winbox-plugin";
import templates from "./vendor/o_spreadsheet_templates.js";

const { Component, App } = compatibility;
installWinBoxPlugin({ showCellIcon: "all" });
```

> Lưu ý: Bạn hoàn toàn có thể trỏ `"@odoo/owl"` / `"@odoo/o-spreadsheet"` trong `importmap` sang CDN (ví dụ `https://cdn.jsdelivr.net/npm/@odoo/owl@3.0.0-alpha.50/dist/owl.es.js`), còn host tĩnh 3 file gọn nhẹ của plugin là `winbox.esm.js`, `winbox-plugin.esm.js`, và `winbox-plugin.css`.

### 1.3 Fallback IIFE (`<script>` thường — cho hệ thống cũ hoặc mở trực tiếp `file://`)

Nếu trang đích không hỗ trợ `<script type="module">` (hoặc cần click đúp mở trực tiếp bằng giao thức `file://` không qua HTTP server), dùng bộ IIFE trong `dist/winbox-plugin.iife.js`:

```html
<link rel="stylesheet" href="./o_spreadsheet.css" />
<link rel="stylesheet" href="./winbox-plugin.css" />

<script src="./owl.iife.js"></script>
<script src="./o_spreadsheet.iife.js"></script>
<script src="./winbox.bundle.min.js"></script>
<script src="./winbox-plugin.iife.js"></script>
<script>
  o_spreadsheet_winbox.installWinBoxPlugin({ showCellIcon: "all" });
</script>
```

> Lưu ý: `winbox-plugin.iife.js` cũng được tách riêng khỏi `winbox.js`, nên cần nạp `winbox.bundle.min.js` (tạo `window.WinBox`) trước `winbox-plugin.iife.js`.

### 1.4 Mở cửa sổ WinBox bằng code từ Store

```ts
import { WinBoxStore } from "@o-spreadsheet/winbox-plugin";

// Bên trong menu action hoặc handler có SpreadsheetChildEnv:
const winBoxStore = env.getStore(WinBoxStore);
winBoxStore.openWindow({
  url: "https://nextapps-de.github.io/winbox/",
  title: "WinBox Docs",
  width: 900,
  height: 600,
  split: "right",
});
```

### 1.5 Unit Test (JSDOM / Vitest)

Truyền `winboxConstructor` giả lập vào `installWinBoxPlugin({ winboxConstructor: MockWinBox })` và dọn dẹp bằng `uninstallWinBoxPlugin()` trong `afterEach` (tham khảo [tests/winbox_plugin.test.ts](../tests/winbox_plugin.test.ts)).

---

## 2. Sổ tay Công thức (Formula Cookbook)

| Tình huống sử dụng | Công thức mẫu |
| --- | --- |
| Mở trang web từ URL trực tiếp | Dán `https://nextapps-de.github.io/winbox/` vào ô |
| Dùng `=HYPERLINK` chuẩn (tự mở trong WinBox) | `=HYPERLINK("https://en.m.wikipedia.org/wiki/" & B5, "Wikipedia: " & B5)` |
| Mở cửa sổ kích thước tùy chỉnh | `=WINBOX(B6, "Hanoi Map (900x600)", 900, 600)` |
| Ghim nửa phải màn hình để vừa xem vừa nhập liệu | `=WINBOX(B7, "Split Right: VisiCalc", 600, 500, "split-right")` |
| Mở hộp thoại Modal giữa sheet | `=WINBOX(B8, "WinBox Docs (Modal)", 760, 520, "modal")` |
| Render HTML động từ các ô tính toán | `=WINBOX.HTML("<div style='padding:20px'><h2>Total: $" & TEXT(B14, "#,##0") & "</h2></div>", "Open KPI Card", 440, 260)` |

---

## 3. Các Lưu ý Kỹ thuật Quan trọng

### 3.1 Định dạng `version` trong `WorkbookData` của `@odoo/o-spreadsheet` v20
Không truyền `version: 20` dạng số nguyên vào dữ liệu khởi tạo `new Model(data)`. Trong `@odoo/o-spreadsheet`, các số nguyên nhỏ bị ánh xạ qua bảng tương thích ngược cũ (`LEGACY_VERSION_MAPPING`, ví dụ `20 -> "18.0.2"`), dẫn đến các bước migration cũ xóa nhầm dữ liệu ô dạng chuỗi. Hãy bỏ trống `version` hoặc lấy từ helper chuẩn:

```js
const data = {
  version: o_spreadsheet.helpers.createEmptyWorkbookData().version,
  sheets: [/* ... */],
};
```

### 3.2 Font icon Material Symbols khi dùng `@odoo/o-spreadsheet@20.0.7` từ npm
Bản phát hành npm `@odoo/o-spreadsheet@20.0.7` chứa `dist/material_symbols_outlined.css` nhưng chưa kèm file font `.woff2` trong thư mục `dist/`. Nếu gặp lỗi `404` cho `material_symbols_outlined_subset.woff2`, hãy tự host file font này cùng thư mục CSS (xem cách tổ chức trong [demo/assets/](../demo/assets/)).

### 3.3 Trang đích chặn nhúng `<iframe>` (`X-Frame-Options` / `CSP`)
Một số trang web bên thứ ba (như trang chủ GitHub hoặc Google) chặn hiển thị trong `<iframe>` bằng header `X-Frame-Options: DENY/SAMEORIGIN` hoặc `Content-Security-Policy: frame-ancestors`. Khi gặp trang như vậy:
- Nhấn nút **`↗` (Open in browser tab)** ngay trên thanh tiêu đề WinBox.
- Hoặc giữ **Ctrl + Click** / **Middle Click** vào liên kết trên ô, hoặc chọn **Chuột phải → Open Link in New Tab**.
