# Hướng dẫn Tích hợp & Sử dụng Công thức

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

### 1.2 Trình duyệt qua `<script>` (IIFE)

Nạp CSS của plugin sau `o_spreadsheet.css`, và nạp `winbox-plugin.iife.js` sau `owl.iife.js` và `o_spreadsheet.iife.js`:

```html
<link rel="stylesheet" href="./o_spreadsheet.css" />
<link rel="stylesheet" href="./winbox-plugin.css" />

<script src="./owl.iife.js"></script>
<script src="./o_spreadsheet.iife.js"></script>
<script src="./winbox.bundle.min.js"></script>
<script src="./winbox-plugin.iife.js"></script>
<script>
  o_spreadsheet_winbox.installWinBoxPlugin({
    showCellIcon: "all",
  });
</script>
```

> Lưu ý: `winbox-plugin.iife.js` đã đóng gói sẵn fallback WinBox, nên vẫn hoạt động ngay cả khi không nạp riêng `winbox.bundle.min.js`.

### 1.3 Triển khai Web Tĩnh (Static Web — Không dùng Node.js Server)

Plugin hỗ trợ chạy hoàn toàn trên web tĩnh (Nginx, Apache, GitHub Pages, Cloudflare Pages, Amazon S3, IIS hoặc mở trực tiếp `file://`) mà không cần Node.js hay bundler trên server.

#### Cách A — Đóng gói thư mục static độc lập (`dist-static/`)

Chạy lệnh sau trên máy build một lần:

```bash
npm run build:static
```

Script [scripts/build_static.mjs](../scripts/build_static.mjs) sẽ tạo thư mục `dist-static/` tự chứa đầy đủ tài nguyên (không cần `node_modules`):

```text
dist-static/
├── index.html
├── app.js
└── vendor/
    ├── bootstrap.min.css
    ├── material_symbols_outlined.css
    ├── material_symbols_outlined_subset.woff2
    ├── o_spreadsheet.css
    ├── o_spreadsheet.iife.js
    ├── o_spreadsheet.xml
    ├── o_spreadsheet_templates.js
    ├── owl.iife.js
    ├── winbox.bundle.min.js
    ├── winbox-plugin.css
    └── winbox-plugin.iife.js
```

Chỉ cần copy nguyên thư mục `dist-static/` lên Nginx / Apache / GitHub Pages / S3 / IIS. Nếu dùng Nginx tự cấu hình MIME, đảm bảo có hỗ trợ `.woff2` và `.xml`:

```nginx
location / {
    root /var/www/o-spreadsheet-winbox;
    index index.html;
    types {
        text/html html;
        text/css css;
        application/javascript js;
        application/xml xml;
        font/woff2 woff2;
    }
}
```

#### Cách B — Web tĩnh kết hợp CDN (không cần copy `node_modules`)

Nếu trang web tĩnh của bạn nạp các thư viện nền từ CDN (`jsdelivr` / `unpkg`), bạn chỉ cần host tĩnh 2 file của plugin là `winbox-plugin.css` và `winbox-plugin.iife.js` (cùng `index.html` + `app.js`):

```html
<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" />
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@odoo/o-spreadsheet@20.0.7/dist/o_spreadsheet.css" />
    <link rel="stylesheet" href="./vendor/material_symbols_outlined.css" />
    <link rel="stylesheet" href="./vendor/winbox-plugin.css" />
    <style>html, body, #app { width: 100%; height: 100%; margin: 0; overflow: hidden; }</style>
  </head>
  <body>
    <div id="app"></div>
    <script defer src="https://cdn.jsdelivr.net/npm/@odoo/owl@3.0.0-alpha.50/dist/owl.iife.js"></script>
    <script defer src="https://cdn.jsdelivr.net/npm/@odoo/o-spreadsheet@20.0.7/dist/o_spreadsheet.iife.js"></script>
    <script defer src="https://cdn.jsdelivr.net/npm/winbox@0.2.82/dist/winbox.bundle.min.js"></script>
    <script defer src="./vendor/winbox-plugin.iife.js"></script>
    <script defer src="./app.js"></script>
  </body>
</html>
```

Và trong `app.js` (khi chạy qua HTTP/HTTPS static host), lấy XML template bằng `fetch`:

```js
const templates = await (
  await fetch("https://cdn.jsdelivr.net/npm/@odoo/o-spreadsheet@20.0.7/dist/o_spreadsheet.xml")
).text();
```

#### Cách C — Chạy Offline 100% qua `file://` (Click đúp `index.html`, không có cả Web Server tĩnh)

Khi mở trực tiếp file HTML bằng giao thức `file://`, trình duyệt chặn hai thứ theo chính sách CORS:
1. `<script type="module">` bị chặn.
2. `fetch("./o_spreadsheet.xml")` bị chặn.

Thư mục `dist-static/` từ lệnh `npm run build:static` giải quyết sẵn cả hai:
- Dùng thẻ `<script defer src="...">` chuẩn (IIFE), không dùng `type="module"`.
- Sinh file `vendor/o_spreadsheet_templates.js` gán sẵn nội dung XML vào `window.O_SPREADSHEET_TEMPLATES`, nên `app.js` đọc trực tiếp mà không cần gọi `fetch()`:

```js
const templates =
  typeof window.O_SPREADSHEET_TEMPLATES === "string"
    ? window.O_SPREADSHEET_TEMPLATES
    : await (await fetch("./vendor/o_spreadsheet.xml")).text();
```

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
