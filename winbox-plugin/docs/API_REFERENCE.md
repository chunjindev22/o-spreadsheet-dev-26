# Tài liệu Tham chiếu API: `@o-spreadsheet/winbox-plugin`

Tài liệu này liệt kê toàn bộ các symbol được export từ [src/index.ts](../src/index.ts) và các class CSS dùng để tùy biến giao diện.

---

## 1. Cài đặt & Cấu hình Plugin

### `installWinBoxPlugin(options?: WinBoxPluginOptions): void`
Đăng ký toàn bộ plugin, store, hàm công thức, URL handler, icon ô, menu và topbar badge vào các registry của `@odoo/o-spreadsheet`. An toàn khi gọi nhiều lần (idempotent thông qua `.replace()`).

#### `WinBoxPluginOptions`

| Thuộc tính | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `interceptWebLinks` | `boolean` | `true` | Chặn link `http(s)://` trong ô mở qua WinBox thay vì tab mới |
| `reuseWindowByUrl` | `boolean` | `true` | Tái sử dụng & focus cửa sổ đang mở nếu trùng URL (khi không có cờ `new`) |
| `showCellIcon` | `"winbox" \| "all" \| "none"` | `"all"` | Hiển thị icon cửa sổ trong ô: mọi link (`"all"`), chỉ `winbox://` (`"winbox"`), hoặc ẩn (`"none"`) |
| `defaultWidth` | `number \| string` | `820` | Chiều rộng mặc định (px hoặc `%`) |
| `defaultHeight` | `number \| string` | `540` | Chiều cao mặc định (px hoặc `%`) |
| `constrainToSheet` | `boolean` | `true` | Giới hạn cửa sổ trong vùng hiển thị giữa Topbar và Bottombar |
| `winboxConstructor` | `WinBoxConstructor` | `undefined` | Inject constructor tùy chỉnh (hữu ích khi unit test với `MockWinBox`) |

### `uninstallWinBoxPlugin(): void`
Gỡ bỏ toàn bộ registry entries, đặt lại constructor tùy chỉnh và gỡ bỏ các global pointer listener của `pointer_guard.ts`.

### `configureWinBoxPlugin(options?: WinBoxPluginOptions): void`
Cập nhật cấu hình runtime (`getWinBoxPluginConfig()`) mà không cần đăng ký lại registry.

### `getWinBoxPluginConfig(): Readonly<RuntimeConfig>`
Đọc bản cấu hình runtime hiện hành.

### `setWinBoxConstructor(ctor?: WinBoxConstructor): void` / `resolveWinBoxConstructor(): WinBoxConstructor`
Ghi đè hoặc phân giải constructor `WinBox` theo thứ tự ưu tiên: `customWinBoxConstructor` → `globalThis.WinBox` → module `"winbox/src/js/winbox.js"`.

---

## 2. `WinBoxStore`

Kế thừa `stores.SpreadsheetStore`. Lấy thể hiện trong Owl component qua `stores.useStore(WinBoxStore)` hoặc trong action menu qua `env.getStore(WinBoxStore)`.

### 2.1 Queries (Getters / Properties)

| Thuộc tính / Phương thức | Kiểu trả về | Mô tả |
| --- | --- | --- |
| `windows` | `WinBoxManagedWindow[]` | Danh sách cửa sổ đang mở (reactive `owl.proxy`) |
| `activeWindowCount` | `number` | Số lượng cửa sổ đang mở |
| `interceptWebLinks` | `boolean` | Trạng thái bật/tắt chặn web link |
| `reuseWindowByUrl` | `boolean` | Trạng thái tái sử dụng cửa sổ theo URL |
| `showCellIcon` | `"winbox" \| "all" \| "none"` | Chế độ hiển thị icon trên ô |
| `hasWindowForCell(sheetId, col, row)` | `boolean` | Kiểm tra ô nguồn đã có cửa sổ đang mở chưa |

### 2.2 Mutators (Void Commands)

| Phương thức | Tham số | Mô tả |
| --- | --- | --- |
| `openWindow(options)` | `WinBoxWindowOptions` | Mở cửa sổ WinBox mới (hoặc tái sử dụng nếu trùng URL) |
| `openFromUrl(rawUrl, overrides?, sourceCell?)` | `string`, `Partial<WinBoxWindowOptions>`, `WinBoxSourceCell` | Phân tích `winbox://` hoặc `http(s)://` rồi gọi `openWindow` |
| `openLauncherDialog()` | — | Mở hộp thoại modal để nhập URL/HTML và kích thước thủ công |
| `focusWindow(id)` | `string` | Khôi phục (nếu đang minimize) và đưa cửa sổ lên trước |
| `closeWindow(id)` | `string` | Đóng cửa sổ theo `id` |
| `closeAll()` | — | Đóng toàn bộ cửa sổ WinBox đang mở |
| `minimizeAll()` | — | Thu gọn tất cả cửa sổ |
| `restoreAll()` | — | Khôi phục và focus tất cả cửa sổ |
| `tileWindows()` | — | Sắp xếp các cửa sổ dạng lưới đều nhau trong vùng làm việc |
| `cascadeWindows()` | — | Xếp các cửa sổ theo tầng bậc từ góc trên trái |
| `togglePinWindow(id)` | `string` | Bật/tắt ghim cửa sổ luôn nổi (`.wb-os-pinned`) |
| `setInterceptWebLinks(enabled)` | `boolean` | Bật/tắt chế độ chặn link web từ ô |
| `toggleInterceptWebLinks()` | — | Đảo trạng thái `interceptWebLinks` |
| `syncTheme()` | — | Đồng bộ class `.wb-os-dark` / `.wb-os-light` theo `getters.isDarkMode()` |

---

## 3. `WinBoxUIPlugin`

Kế thừa `UIPlugin` và đăng ký tại `featurePluginRegistry` với key `"winbox_ui"`.

| Getter trên `model.getters` | Kiểu trả về | Mô tả |
| --- | --- | --- |
| `isWinBoxPluginInstalled()` | `boolean` | Luôn trả về `true` khi plugin đã được cài vào Model |
| `getCellWinBoxOptions(position)` | `WinBoxWindowOptions \| undefined` | Trích xuất cấu hình WinBox từ link của ô tại `position` (`winbox://` hoặc `http(s)://`) |

---

## 4. Kiểu dữ liệu (`src/types.ts`)

### `WinBoxSplitMode`
```ts
type WinBoxSplitMode = "right" | "left" | "top" | "bottom";
```

### `WinBoxSourceCell`
```ts
interface WinBoxSourceCell {
  sheetId: string;
  col: number;
  row: number;
}
```

### `WinBoxWindowOptions`
```ts
interface WinBoxWindowOptions {
  id?: string;
  title?: string;
  url?: string;
  html?: string;
  width?: number | string;
  height?: number | string;
  x?: number | string;
  y?: number | string;
  min?: boolean;
  max?: boolean;
  fullscreen?: boolean;
  modal?: boolean;
  split?: WinBoxSplitMode;
  reuse?: boolean;
  background?: string;
  className?: string;
  sourceCell?: WinBoxSourceCell;
}
```

### `WinBoxManagedWindow`
```ts
interface WinBoxManagedWindow {
  id: string;
  title: string;
  url?: string;
  isHtml: boolean;
  minimized: boolean;
  maximized: boolean;
  fullscreen: boolean;
  pinned: boolean;
  sourceCell?: WinBoxSourceCell;
  createdAt: number;
}
```

---

## 5. Tiện ích URL Scheme, Pointer Guard & Thành phần UI

- **URL Scheme ([src/url_scheme.ts](../src/url_scheme.ts)):**
  - `WINBOX_SCHEME_PREFIX` (`"winbox://open"`)
  - `buildWinBoxUrl(payload)`
  - `parseWinBoxUrl(rawUrl)`
  - `applyOptionFlags(target, rawOptions)`
  - `formatWinBoxUrlRepresentation(rawUrl)`
  - `sanitizeLinkLabel(label)`
  - `withHttps(url)`, `isWinBoxUrl(url)`, `isHttpUrl(url)`
- **Pointer Guard ([src/pointer_guard.ts](../src/pointer_guard.ts)):**
  - `installPointerGuard()`, `uninstallPointerGuard()`
  - `cancelSpreadsheetPointerDrag()`
  - `runAfterPointerRelease(fn)`
- **Công thức ([src/functions.ts](../src/functions.ts)):**
  - `WINBOX_FUNCTION`, `WINBOX_HTML_FUNCTION`
- **Owl Component ([src/components/topbar_badge.ts](../src/components/topbar_badge.ts)):**
  - `WinBoxTopbarBadge`

---

## 6. Tham chiếu CSS Classes

| Selector | Mục đích |
| --- | --- |
| `.winbox.wb-os-window` | Style khung WinBox mặc định tích hợp với bảng tính |
| `.winbox.wb-os-light` / `.winbox.wb-os-dark` | Biến thể giao diện sáng/tối đồng bộ với `UPDATE_COLOR_SCHEME` |
| `.winbox.wb-os-pinned` | Trạng thái ghim nổi (`z-index: 5000 !important`, viền highlight vàng) |
| `.wb-ctrl-reload`, `.wb-ctrl-external`, `.wb-ctrl-pin`, `.wb-ctrl-locate` | Các nút custom trên `.wb-control` ở thanh header |
| `.o-wb-topbar-badge` | Badge đếm cửa sổ hiển thị ở góc phải Topbar |
| `body.wb-sheet-pointer-active .winbox iframe` | Vô hiệu hóa `pointer-events` trên iframe trong lúc kéo chọn ô |
