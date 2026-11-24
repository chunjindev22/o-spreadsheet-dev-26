# Đặc tả Kỹ thuật: `@o-spreadsheet/winbox-plugin`

Tài liệu này mô tả kiến trúc, giao thức URL, hợp đồng API nội bộ, tích hợp registry và cơ chế cô lập sự kiện của plugin **WinBox** dành cho `@odoo/o-spreadsheet` v20.x.

---

## 1. Tổng quan & Phạm vi

### 1.1 Mục tiêu
`@o-spreadsheet/winbox-plugin` biến bảng tính `o-spreadsheet` thành một không gian làm việc đa cửa sổ, cho phép người dùng mở trực tiếp các liên kết web, web app, bản đồ, tài liệu hoặc nội dung HTML động được sinh từ công thức ô ngay bên trên lưới bảng tính thông qua thư viện **WinBox.js** (`winbox@^0.2.82`) mà không rời khỏi tab trình duyệt hiện tại.

### 1.2 Giới hạn & Ranh giới thiết kế
- **Trạng thái phiên làm việc tạm thời (Transient UI State):** Toàn bộ danh sách cửa sổ, vị trí, kích thước, trạng thái minimize/maximize/fullscreen/pin chỉ tồn tại trong bộ nhớ phiên làm việc (`WinBoxStore` + `WinBoxUIPlugin`). Plugin **không** đăng ký `CorePlugin`, **không** thay đổi cấu trúc `WorkbookData` JSON khi `exportData()` / `exportXLSX()`, và **không** tạo lịch sử Undo/Redo hay đồng bộ collaborative.
- **Độc lập gói:** Plugin không sửa đổi mã nguồn lõi của `@odoo/o-spreadsheet`, giao tiếp hoàn toàn qua public exports (`Model`, `UIPlugin`, `stores`, `registries`, `helpers`, `links`, `compatibility`).

### 1.3 Ma trận Tương thích & Đầu ra Build

| Thành phần | Yêu cầu / Đầu ra |
| --- | --- |
| `@odoo/o-spreadsheet` | `^20.0.0` (kiểm thử với `20.0.7`) |
| `@odoo/owl` | `>=3.0.0-alpha.50` |
| `winbox` | `^0.2.82` |
| ESM Bundle | `dist/index.esm.js` (`"module"` / `"import"`) |
| CJS Bundle | `dist/index.cjs` (`"main"` / `"require"`) |
| Browser IIFE | `dist/winbox-plugin.iife.js` (global `o_spreadsheet_winbox`) |
| Stylesheet | `dist/winbox-plugin.css` (gộp `winbox.min.css` + `src/styles/winbox_plugin.css`) |
| TypeScript Types | `dist/index.d.ts` |

### 1.4 Các Mô hình Triển khai (Deployment Topologies)

| Mô hình | Yêu cầu Runtime | Cơ chế nạp XML Template & Plugin |
| --- | --- | --- |
| **Bundler / ESM** | Vite, Webpack, Rollup (`@odoo/o-spreadsheet`, `@odoo/owl`, `winbox`) | `import { installWinBoxPlugin } from "@o-spreadsheet/winbox-plugin"` |
| **Pure Static HTTP Hosting** | Nginx, Apache, GitHub Pages, S3, IIS (không cần Node.js) | Thư mục `dist-static/` (tạo qua `npm run build:static`) với thẻ `<script defer>` và `vendor/*` |
| **Serverless `file://` Offline** | Mở trực tiếp `dist-static/index.html` trên trình duyệt | Không dùng `<script type="module">`; XML template nhúng sẵn qua `vendor/o_spreadsheet_templates.js` (`window.O_SPREADSHEET_TEMPLATES`) |

---

## 2. Kiến trúc Hệ thống

### 2.1 Sơ đồ Thành phần & Phụ thuộc

```mermaid
flowchart TD
    Entry["index.ts (Public API)"] --> Installer["menus_and_icons.ts (install/uninstall)"]
    Installer --> Store["WinBoxStore (SpreadsheetStore)"]
    Installer --> UIPlugin["WinBoxUIPlugin (UIPlugin)"]
    Installer --> Formulas["functions.ts (WINBOX / WINBOX.HTML)"]
    Installer --> Badge["WinBoxTopbarBadge (Owl Component)"]
    Installer --> Guard["pointer_guard.ts (Drag Isolation)"]

    Formulas --> Scheme["url_scheme.ts (winbox://open)"]
    UIPlugin --> Scheme
    Store --> Scheme
    Store --> Loader["winbox_loader.ts (WinBox Resolver)"]
    Store --> Guard
    Badge --> Store

    Installer --> OSReg["o-spreadsheet registries (url, cellIcon, menus, functions, topbar)"]
    Store --> OSStore["o-spreadsheet globalStores & ModelStore"]
```

### 2.2 Luồng Tương tác End-to-End (Mở Link từ Ô)

```mermaid
sequenceDiagram
    participant User as Người dùng
    participant Grid as GridOverlay / Grid (o-spreadsheet)
    participant Guard as pointer_guard.ts
    participant Registry as iconsOnCellRegistry / urlRegistry
    participant Store as WinBoxStore
    participant WB as WinBox Instance

    User->>Grid: pointerdown trên icon/link ô
    Grid->>Grid: Grid.onCellClicked() -> startDnd()
    Grid->>Registry: clickedIcon.onClick(pos, env)
    Registry->>Guard: runAfterPointerRelease(openCellInWinBox)
    Guard->>window: dispatch synthetic pointerup (WeakSet)
    Note over Grid,Guard: startDnd của o-spreadsheet dừng ngay lập tức
    User->>window: pointerup vật lý (distance <= 12px)
    Guard->>Store: openCellInWinBox(env, pos)
    Store->>Store: Kiểm tra reuseWindowByUrl & tính WorkspaceBounds
    Store->>WB: new WinBox(constructorOptions)
    Store->>WB: attachCustomControls (locate, pin, external, reload)
    User->>WB: Đóng cửa sổ / Unmount Spreadsheet
    WB->>Store: onclose() / container.dispose() -> xóa khỏi state.windows
```

### 2.3 Nguyên tắc CQS & Reactive Store (`WinBoxStore`)
Trong `@odoo/o-spreadsheet`, các phương thức nằm trong mảng `mutators` của `SpreadsheetStore` được bọc bởi `proxifyStoreMutation`, khiến lời gọi qua `useStore` hoặc `env.getStore` luôn trả về `undefined` và kích hoạt re-render ứng dụng:
- **Mutators (Commands — trả về `void`):** `openWindow`, `openFromUrl`, `openLauncherDialog`, `focusWindow`, `closeWindow`, `closeAll`, `minimizeAll`, `restoreAll`, `tileWindows`, `cascadeWindows`, `togglePinWindow`, `setInterceptWebLinks`, `toggleInterceptWebLinks`, `syncTheme`.
- **Queries (Getters / Readonly Properties):** `windows`, `activeWindowCount`, `interceptWebLinks`, `reuseWindowByUrl`, `showCellIcon`, `hasWindowForCell`.
- **Tách Proxy & DOM:** Trạng thái phản ứng nằm trong `owl.proxy({ windows, interceptWebLinks, ... })` để `WinBoxTopbarBadge` và các menu tự cập nhật cả khi thao tác từ các nút native của WinBox (`onminimize`, `onmaximize`, `onfullscreen`, `onrestore`, `onclose`). Các thể hiện `WinBoxInstance` thật được giữ trong `private instances = new Map<string, WinBoxInstance>()` (không bao giờ bọc `owl.proxy` quanh DOM node).

---

## 3. Đặc tả Giao thức `winbox://` URL Scheme

### 3.1 Cấu trúc URL
```text
winbox://open?url=<encoded>&html=<encoded>&title=<encoded>&w=<encoded>&h=<encoded>&opts=<encoded>
```
Trong đó:
- `url`: URL đích (`http://` hoặc `https://`). Nếu thiếu scheme sẽ tự chuẩn hóa bằng `https://`.
- `html`: Nội dung HTML inline cần render vào `winbox.body` (chỉ dùng khi không có `url`).
- `title`: Tiêu đề thanh header của WinBox.
- `w`, `h`: Chiều rộng/cao ban đầu (số pixel như `820`, hoặc phần trăm như `60%`).
- `opts`: Chuỗi các cờ tùy chọn cách nhau bởi khoảng trắng, dấu phẩy hoặc dấu chấm phẩy.

### 3.2 Quy tắc Mã hóa An toàn với Markdown Link
`o-spreadsheet` nhận diện link trong ô bằng biểu thức `/^\[(.+)\]\((.+)\)$/` (`MARKDOWN_LINK_REGEX`):
1. Mỗi giá trị tham số query được mã hóa qua `encodeURIComponent(value)` và **bắt buộc thay thế tiếp `(` → `%28`, `)` → `%29`** để các URL/HTML chứa dấu ngoặc đơn không phá vỡ cú pháp `[label](url)`.
2. Nhãn hiển thị (`sanitizeLinkLabel`) chuyển mọi `\r\n` thành khoảng trắng và thay `[` / `]` thành `(` / `)`.

### 3.3 Bảng Cờ `opts` Hỗ trợ

| Cờ (`opts`) | Thuộc tính `WinBoxWindowOptions` | Hành vi |
| --- | --- | --- |
| `modal` | `modal: true` | Mở ở chế độ modal căn giữa vùng làm việc, khóa nền |
| `max` / `maximized` | `max: true` | Mở ở trạng thái phóng to tối đa vùng sheet |
| `min` / `minimized` | `min: true` | Mở ở trạng thái thu gọn xuống thanh đáy |
| `fullscreen` | `fullscreen: true` | Gọi `instance.fullscreen(true)` sau khi khởi tạo |
| `split-right` | `split: "right"` | Ghim vào 50% bên phải vùng sheet |
| `split-left` | `split: "left"` | Ghim vào 50% bên trái vùng sheet |
| `split-top` | `split: "top"` | Ghim vào 50% nửa trên vùng sheet |
| `split-bottom` | `split: "bottom"` | Ghim vào 50% nửa dưới vùng sheet |
| `new` / `no-reuse` | `reuse: false` | Luôn tạo cửa sổ mới kể cả khi trùng URL |
| `reuse` | `reuse: true` | Bắt buộc tái sử dụng cửa sổ đang mở cùng URL |
| `bg=<color>` | `background: "<color>"` | Đổi màu nền viền/header WinBox (ví dụ `bg=#1e293b`) |

---

## 4. Đặc tả Công thức Bảng tính

### 4.1 `=WINBOX(url, [link_label], [width], [height], [options])`
- **Tham số:**
  1. `url (string)`: URL trang web, hoặc chuỗi HTML bắt đầu bằng `html:` hoặc `<`.
  2. `link_label (string, optional)`: Nhãn hiển thị trong ô và tiêu đề cửa sổ.
  3. `width (string, optional)`: Chiều rộng (`820` hoặc `"60%"`).
  4. `height (string, optional)`: Chiều cao (`540` hoặc `"70%"`).
  5. `options (string, optional)`: Chuỗi cờ `opts` (xem mục 3.3).
- **Giá trị trả về:** Chuỗi Markdown `[displayLabel](winbox://open?...)` để engine đánh giá của `o-spreadsheet` tự tạo `EvaluatedCell.link`. Nếu `url` rỗng, trả về `{ value: rawLabel }`.

### 4.2 `=WINBOX.HTML(html, [title], [width], [height], [options])`
- **Tham số:**
  1. `html (string)`: Mã HTML sinh động từ dữ liệu ô (ví dụ ghép với `TEXT(...)`, `SUM(...)`, `AVERAGE(...)`).
  2. `title (string, optional)`: Tiêu đề cửa sổ & nhãn ô (mặc định `"HTML View"`).
  3. `width`, `height`, `options`: Tương tự `=WINBOX`.
- **Giá trị trả về:** Chuỗi Markdown `[displayLabel](winbox://open?html=...)`. Nếu `html` chỉ toàn khoảng trắng, trả về `{ value: rawTitle }`.

### 4.3 Chặn Link Web Chuẩn (`http://` / `https://` & `=HYPERLINK`)
- Khi `interceptWebLinks` đang bật (mặc định `true`), `urlRegistry` (`winbox_web_url`, `sequence: 10`) định tuyến cú click vào `WinBoxStore.openFromUrl(...)`.
- Nếu người dùng nhấn giữ **Ctrl + Click** hoặc **Middle Click** (`isMiddleClick === true`), hoặc khi `interceptWebLinks === false`, liên kết được mở bằng `window.open(url, "_blank", "noopener,noreferrer")`.

---

## 5. Bảng Đăng ký Extension Registries

Tất cả các mục đều đăng ký bằng `.replace(...)` (idempotent) trong `installWinBoxPlugin()` và gỡ sạch bằng `.remove(...)` trong `uninstallWinBoxPlugin()`:

| Registry | Key | Sequence / Priority | Vai trò |
| --- | --- | --- | --- |
| `featurePluginRegistry` | `winbox_ui` | — | Đăng ký `WinBoxUIPlugin` (cung cấp model getters) |
| `stores.globalStores` | `winbox` | — | Đăng ký `WinBoxStore` gắn với vòng đời `<Spreadsheet>` |
| `functionRegistry` | `WINBOX` | — | Công thức `=WINBOX(...)` |
| `functionRegistry` | `WINBOX.HTML` | — | Công thức `=WINBOX.HTML(...)` |
| `urlRegistry` | `winbox_scheme` | `sequence: -10` | Xử lý scheme `winbox://` (`isExternal: false`) |
| `urlRegistry` | `winbox_web_url` | `sequence: 10` | Chặn URL `http(s)://` khi bật `interceptWebLinks` |
| `iconsOnCellRegistry` | `winbox_cell_icon` | `priority: 6` | Vẽ icon cửa sổ 16px bên phải ô có link |
| `cellMenuRegistry` | `winbox_open_cell` | `sequence: 151` | Menu chuột phải: *Open in WinBox* |
| `cellMenuRegistry` | `winbox_split_right` | `sequence: 152` | Menu chuột phải: *Open in WinBox (Split Right)* |
| `cellMenuRegistry` | `winbox_open_new_tab` | `sequence: 153` | Menu chuột phải: *Open Link in New Tab* |
| `topbarMenuRegistry` | `winbox` | `sequence: 65` | Menu **Windows** (Launcher, Tile, Cascade, danh sách cửa sổ động) |
| `topbarComponentRegistry` | `winbox_topbar_badge` | `sequence: 5` | Badge đếm số cửa sổ đang mở trên Topbar |

---

## 6. Quản lý Khung nhìn, Z-Index, Theme & Cô lập Kéo Chuột

### 6.1 Tính Khung nhìn Bảng tính (`getWorkspaceBounds`)
Khi `constrainToSheet: true` (mặc định), `WinBoxStore` đo bounding rect của `.o-spreadsheet`, trừ đi `.o-spreadsheet-topbar-wrapper` (phía trên) và `.o-spreadsheet-bottombar-wrapper` (phía dưới) để truyền `top`, `left`, `right`, `bottom` vào WinBox:
- Cửa sổ mở mới dạng nổi tự dịch chuyển bậc thang (`cascadeStep % 6`, mỗi bước `+28px`).
- `tileWindows()` chia lưới `cols = ceil(sqrt(n))`, `rows = ceil(n / cols)` phủ khít vùng làm việc.
- Nếu chạy trong môi trường không có layout DOM (ví dụ JSDOM test), tự fallback về khung mặc định `1280×720`.

### 6.2 Cô lập Sự kiện Kéo Chuột (`pointer_guard.ts`)
Vì `o-spreadsheet` khởi chạy kéo chọn vùng ô (`Grid.onCellClicked` → `startDnd`) ngay ở `pointerdown`:
1. **Hủy drag tổng hợp (`cancelSpreadsheetPointerDrag`):** Phát sự kiện `pointerup` được đánh dấu bằng `WeakSet` lên `window` để dừng ngay `pointermove` và `blockKeyboard` của `startDnd`.
2. **Trì hoãn mở tới khi nhả chuột (`runAfterPointerRelease`):** Nếu đang giữ phím chuột vật lý, chờ sự kiện `pointerup` thật; chỉ mở WinBox khi khoảng cách di chuyển `Math.hypot(dx, dy) <= 12px`.
3. **Bảo vệ `<iframe>` và nút `.wb-control`:**
   - Khi `pointerdown` xảy ra ngoài `.winbox`, gắn class `wb-sheet-pointer-active` lên `document.body` để đặt `pointer-events: none !important` cho `.winbox iframe` suốt quá trình kéo trên sheet.
   - `.wb-header` dùng `display: flex` tách biệt `.wb-drag` và `.wb-control`, đồng thời chặn nổi bọt `mousedown`, `pointerdown`, `touchstart` trên `.wb-control` và `.o-wb-topbar-badge`.

### 6.3 Phân lớp Z-Index & Đồng bộ Theme
- **Z-index:** WinBox thường (`>= 10`) < WinBox đã ghim `.wb-os-pinned` (`5000 !important`) < Popover/Menu của `o-spreadsheet` (`.o-spreadsheet .o-popover`: `9999 !important`).
- **Dark Mode:** `WinBoxStore.handle(cmd)` lắng nghe `UPDATE_COLOR_SCHEME` và chuyển đổi class `.wb-os-dark` / `.wb-os-light` cho toàn bộ các cửa sổ đang mở.
