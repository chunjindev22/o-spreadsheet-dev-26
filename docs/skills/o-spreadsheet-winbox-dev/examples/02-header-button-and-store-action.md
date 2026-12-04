# Ví dụ 2: Thêm nút "Làm mờ 50% (Dim)" trên thanh tiêu đề WinBox & Menu Topbar

Ví dụ này giải thích cách thêm trạng thái UI vào `WinBoxStore`, gắn nút bấm mới lên thanh tiêu đề WinBox và thêm mục tương ứng vào thanh menu `Windows` trên Topbar mà **không dính 3 cái bẫy phổ biến nhất** của `o-spreadsheet` + `WinBox.js`.

---

## 1. Bài toán thực tế

Người dùng muốn có nút **"Làm mờ cửa sổ (50% opacity)"** ngay trên thanh tiêu đề cửa sổ nổi WinBox (bên cạnh nút Ghim `Pin`) để vừa xem tài liệu tham khảo vừa nhìn xuyên qua thấy số liệu bảng tính bên dưới.

---

## 2. Ba cái bẫy kinh điển (❌ Sai vs ✅ Đúng)

### Bẫy 1: Trả về giá trị từ mutator của `SpreadsheetStore`
`o-spreadsheet` bọc mọi hàm trong mảng `mutators` bằng `proxifyStoreMutation`, khiến hàm mutator **luôn trả về `undefined`** dù bạn có `return` gì bên trong.

```ts
// ❌ SAI: isDim sẽ LUÔN là undefined khi gọi qua store trong Owl/UI!
mutators = ["toggleDimWindow"] as const;
toggleDimWindow(id: string): boolean {
  this.dimmedIds.add(id);
  return true; // <-- bị proxifyStoreMutation nuốt mất!
}
const isDim = winBoxStore.toggleDimWindow(id); // undefined!

// ✅ ĐÚNG (Chuẩn CQS): Mutator trả về void; đọc trạng thái qua getter hoặc state được owl.proxy bọc
mutators = ["toggleDimWindow"] as const;
toggleDimWindow(id: string): void {
  const managed = this.state.windows.find((w) => w.id === id);
  if (!managed) return;
  managed.dimmed = !managed.dimmed;
  // ...cập nhật DOM
}
isDimmed(id: string): boolean {
  return Boolean(this.state.windows.find((w) => w.id === id)?.dimmed);
}
```

### Bẫy 2: Truy cập thẳng `instance.dom` (Vỡ khi chạy bản static `dist-static/`)
Trong `winbox.bundle.min.js`, Closure Compiler rút gọn thuộc tính `this.dom` thành `this.g` và chỉ giữ nguyên `this.window`.

```ts
// ❌ SAI: Chạy dev bằng source thì được, sang dist-static/ là crash TypeError!
instance.dom.classList.toggle("wb-os-dimmed", managed.dimmed);

// ✅ ĐÚNG: Luôn dùng helper getDomElement(instance)
const rootEl = this.getDomElement(instance); // trả về: instance.window || instance.dom
rootEl?.classList.toggle("wb-os-dimmed", managed.dimmed);
```

### Bẫy 3: Quên chặn lan truyền sự kiện chuột trên nút thanh tiêu đề
Nút nằm trong `.wb-header`, ngay cạnh vùng kéo cửa sổ `.wb-drag`. Nếu không chặn `mousedown`/`pointerdown`, người dùng vừa bấm nút làm mờ thì cửa sổ bị dính vào con trỏ chuột (hoặc lưới `o-spreadsheet` kích hoạt kéo chọn ô).

```ts
// ❌ SAI: Chỉ xử lý click
instance.addControl({
  class: "wb-ctrl-dim",
  click: () => this.toggleDimWindow(managed.id),
});

// ✅ ĐÚNG: Chặn cả event trong click lẫn mousedown/pointerdown trên .wb-control
// (WinBoxStore đã có sẵn this.isolateHeaderControls(instance), chỉ cần nhớ chặn ở click)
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

---

## 3. Code mẫu đầy đủ theo từng file

### Bước A: Thêm trường `dimmed` vào `WinBoxManagedWindow` (`winbox-plugin/src/types.ts`)

```ts
export interface WinBoxManagedWindow {
  id: string;
  title: string;
  url?: string;
  isHtml: boolean;
  modal: boolean;
  minimized: boolean;
  maximized: boolean;
  fullscreen: boolean;
  pinned: boolean;
  dimmed: boolean; // <-- Thêm cờ trạng thái reactive
  sourceCell?: WinBoxSourceCell;
  createdAt: number;
}
```

### Bước B: Cập nhật `WinBoxStore` (`winbox-plugin/src/winbox_store.ts`)

```ts
// 1. Khai báo tên mutator mới
mutators = [
  "openWindow",
  // ...
  "togglePinWindow",
  "toggleDimWindow", // <-- Thêm vào mutators
  "syncTheme",
] as const;

// 2. Khởi tạo dimmed: false trong đối tượng WinBoxManagedWindow khi openWindow()
const managed: WinBoxManagedWindow = {
  id,
  title,
  url: effectiveOptions.url,
  isHtml: Boolean(effectiveOptions.html),
  modal: Boolean(effectiveOptions.modal),
  minimized: Boolean(effectiveOptions.min),
  maximized: Boolean(effectiveOptions.max),
  fullscreen: Boolean(effectiveOptions.fullscreen),
  pinned: false,
  dimmed: false,
  sourceCell: effectiveOptions.sourceCell,
  createdAt: Date.now(),
};

// 3. Thêm mutator chuẩn CQS (trả về void)
toggleDimWindow(id: string): void {
  const managed = this.state.windows.find((w) => w.id === id);
  const instance = this.instances.get(id);
  if (!managed || !instance) {
    return;
  }
  managed.dimmed = !managed.dimmed;
  if (managed.dimmed) {
    instance.addClass("wb-os-dimmed");
  } else {
    instance.removeClass("wb-os-dimmed");
  }
}

// 4. Gắn nút lên thanh tiêu đề trong attachCustomControls()
instance.addControl({
  index: 0,
  class: "wb-ctrl-dim",
  click: (event) => {
    event.stopPropagation();
    event.preventDefault();
    this.toggleDimWindow(managed.id);
  },
});
this.setControlTitle(instance, "wb-ctrl-dim", "Làm mờ cửa sổ (50%)");
```

### Bước C: Thêm vào menu động trên Topbar (`winbox-plugin/src/menus_and_icons.ts`)

```ts
// Trong children của registries.topbarMenuRegistry.replace(REGISTRY_KEYS.topbarMenu, ...)
{
  id: "winbox_toggle_dim_latest",
  name: "Làm mờ / Hiện rõ cửa sổ trên cùng",
  sequence: 65,
  isReadonlyAllowed: true,
  isEnabledOnLockedSheet: true,
  isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
  isActive: (env) => Boolean(env.getStore(WinBoxStore).windows.at(-1)?.dimmed),
  execute: (env) => {
    const store = env.getStore(WinBoxStore);
    const topWin = store.windows.at(-1);
    if (topWin) {
      store.toggleDimWindow(topWin.id);
    }
  },
},
```

### Bước D: Thêm CSS cho icon nút và hiệu ứng mờ (`winbox-plugin/src/styles/winbox_plugin.css`)

```css
/* Hiệu ứng làm mờ nhưng vẫn tương tác được khi rê chuột */
.winbox.wb-os-dimmed {
  opacity: 0.48;
  transition: opacity 0.15s ease;
}

.winbox.wb-os-dimmed:hover {
  opacity: 0.92;
}

/* Icon nút làm mờ trên thanh tiêu đề */
.wb-ctrl-dim {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2'%3E%3Ccircle cx='12' cy='12' r='8'/%3E%3Cpath d='M12 4a8 8 0 0 0 0 16z' fill='white'/%3E%3C/svg%3E");
}
```
