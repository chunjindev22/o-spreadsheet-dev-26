# `WinBox.js` v0.2.82 — API, Internals & CSS Gotchas

This reference summarizes `winbox@0.2.82` behavior directly from `winbox/src/js/winbox.js`, `winbox/dist/winbox.bundle.min.js`, and `winbox/dist/css/winbox.min.css` so you do not need to inspect `winbox/`.

---

## 1. Constructor & Options Quirks

```ts
new WinBox(options: WinBoxConstructorOptions)
new WinBox(title: string, options?: WinBoxConstructorOptions)
```

### Important Constructor Behaviors
- **`fullscreen` is NOT handled in constructor params:** Unlike `min` and `max`, passing `{ fullscreen: true }` to `new WinBox(...)` does nothing. Call `instance.fullscreen(true)` immediately after construction.
- **Viewport constraints (`top`, `right`, `bottom`, `left`):**
  - Accepts numeric pixels or `%`.
  - When `maximize()` is called, WinBox resizes to `(root_w - left - right, root_h - top - bottom)` and moves to `(left, top)`.
  - Numeric `x` and `y` in `new WinBox({ x, y, ... })` are absolute viewport coordinates, so add `bounds.left` / `bounds.top` yourself (except `"center"`, which WinBox computes relative to `(viewport_w - width) / 2`).
- **DOM property difference (`src/js/winbox.js` vs `dist/winbox.bundle.min.js`):**
  - Unminified source exposes `this.dom` and `this.window` (`this.window = this.dom`).
  - Closure-compiled `winbox.bundle.min.js` mangles `this.dom` to `this.g` and only exports **`this.window`** (`instance.dom` is `undefined`).
  - **Rule:** Always resolve the root element via `instance.window || instance.dom`.

---

## 2. Lifecycle Callbacks (Exact Signatures)

- `oncreate(options)` — called at end of constructor (`this` = instance).
- `onclose(force?: boolean): boolean | void` — return truthy to abort closing; falsy allows closing (`instance.close(true)` passes `force = true`).
- **Zero-argument state callbacks:** `onminimize()`, `onmaximize()`, `onfullscreen()`, `onrestore()`, `onfocus()`, `onblur()`, `onshow()`, `onhide()` take **no boolean parameter** (unlike what some external docs claim). Inspect `instance.min` / `instance.max` / `instance.full` or update state per callback.
- `onmove(x: number, y: number)`, `onresize(width: number, height: number)`.

---

## 3. Instance Methods & Custom Controls

- `setTitle(title)`, `setUrl(url, onload?)`, `setBackground(color)`, `mount(el)`, `unmount(dest?)`
- `focus(state?)`, `blur(state?)`, `hide(state?)`, `show(state?)`
- `minimize(state?)`, `maximize(state?)`, `fullscreen(state?)`, `restore()`
  - Note: `minimize(false)` calls `this.restore()`.
- `resize(w?, h?, _skip_update?)`, `move(x?, y?, _skip_update?)`, `close(force?)`
- `addClass(cls)`, `removeClass(cls)`, `toggleClass(cls)`
- `addControl({ index?: number, class: string, image?: string, click?: (event, winbox) => void })`, `removeControl(cls)`
  - `addControl` inserts a `<span>` into `.wb-control` at `childNodes[index || 0]`. It does NOT accept a `title` field — set `el.title = "..."` via `querySelector("." + className)` on `instance.window || instance.dom`.

---

## 4. Critical CSS & Event Conflicts (and Fixes)

### 4.1 Bootstrap 5 `.modal` Collision
- `winbox.bundle.min.js` injects its `<style>` tag as **`head.firstChild`** (before `bootstrap.min.css`).
- Bootstrap 5 defines `.modal { display: none; width: 100%; height: 100%; overflow-x: hidden; overflow-y: auto; }` with higher cascade order, **completely hiding any WinBox with `modal: true`** (`class="winbox ... modal"`).
- Furthermore, placing `overflow: hidden` on `.winbox.wb-os-window` clips `.winbox.modal:after` (the fullscreen dark backdrop).
- **Required Fix (in `winbox_plugin.css`):**
  - Keep `.winbox.wb-os-window` free of `overflow: hidden`; round corners on `.wb-header` and `.wb-body` instead (and reset `border-radius: 0` on `.max` / `.min`).
  - Neutralize Bootstrap's `.modal`:
    ```css
    .winbox.modal:not(.hide) {
      display: block !important;
      overflow: visible !important;
      contain: none !important;
      z-index: 6000 !important;
    }
    .winbox.modal:after {
      top: -100vh !important;
      left: -100vw !important;
      right: -100vw !important;
      bottom: -100vh !important;
    }
    ```

### 4.2 Header Drag vs Button Click Conflict
- Default WinBox `.wb-header` places floated `.wb-control` over block `.wb-drag` (`mousedown` / `touchstart` drag listener).
- **Fix:**
  1. Style `.wb-header` with `display: flex; align-items: center; justify-content: space-between;` so `.wb-drag` (`flex: 1 1 auto; order: 1`) and `.wb-control` (`float: none !important; flex: 0 0 auto; order: 2; z-index: 5`) never overlap.
  2. Attach bubble-phase `mousedown`, `pointerdown`, and `touchstart` listeners on `.wb-control` calling `stopPropagation()` + `preventDefault()` (preserving `click` events and `self.dom` capture focus).

### 4.3 `<iframe>` Pointer Capture During Sheet Drags
- While `wb-lock` (WinBox drag) or `wb-sheet-pointer-active` (spreadsheet drag) is active on `document.body`, set:
  ```css
  body.wb-lock .winbox iframe,
  body.wb-sheet-pointer-active .winbox iframe {
    pointer-events: none !important;
  }
  ```
  so iframes never swallow `pointerup` / `mouseup` events.
