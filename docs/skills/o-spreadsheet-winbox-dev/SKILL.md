---
name: o-spreadsheet-winbox-dev
description: >-
  Pre-digested architecture, API contracts, registry recipes, and gotchas for developing,
  extending, debugging, or bundling plugins on @odoo/o-spreadsheet v20 and WinBox.js 0.2.82
  in this repository. Use when building features, formulas, UI integrations, static bundles,
  or debugging events/CSS in winbox-plugin/ so the agent avoids scanning source/ and winbox/.
---

# Developing Plugins for `@odoo/o-spreadsheet` v20 + `WinBox.js`

Use this skill and its `references/` instead of scanning `source/` or `winbox/`. Only inspect `source/` or `winbox/` if a specific internal symbol is undocumented here.

## Reference Manuals (Read On Demand)

1. **`o-spreadsheet` v20 Internals, Registries & Traps:**
   [o-spreadsheet-v20-internals.md](./references/o-spreadsheet-v20-internals.md)
2. **`WinBox.js` 0.2.82 API, Bundle Quirks & Bootstrap CSS Fixes:**
   [winbox-internals-and-gotchas.md](./references/winbox-internals-and-gotchas.md)
3. **`winbox-plugin` File Map, Build Pipeline & Test Harness:**
   [winbox-plugin-map.md](./references/winbox-plugin-map.md)

## Quick Decision Table: Where to Put New Code

| Goal | Mechanism in `@odoo/o-spreadsheet` | Notes |
| --- | --- | --- |
| Transient UI state + command reactions | `class MyStore extends stores.SpreadsheetStore` + `stores.globalStores.replace(...)` | Mutators MUST return `void`; expose state via getters backed by `owl.proxy` |
| UI getters on `model.getters` | `class MyUIPlugin extends UIPlugin` + `registries.featurePluginRegistry.replace(...)` | Never stores persisted workbook data |
| Persisted workbook data (undo/redo/JSON) | `CorePlugin` + `corePluginRegistry` | Requires `history.update(...)` and `export`/`import` hooks |
| Custom spreadsheet formula (`=FOO(...)`) | `registries.functionRegistry.replace("FOO", spec)` | `compute` receives `Arg` (handle `isMatrix`) and returns `FunctionResultObject` |
| Custom URL protocol (`myscheme://...`) | `registries.urlRegistry.replace("key", LinkSpec)` | Lower `sequence` wins (`winbox_scheme` uses `-10`; web fallback uses `10`) |
| Clickable icon drawn inside grid cell | `registries.iconsOnCellRegistry.replace("key", cb)` | `onClick` fires on **`pointerdown`** — wrap window-opening calls with `runAfterPointerRelease` |
| Right-click grid / Topbar menu item | `cellMenuRegistry` / `topbarMenuRegistry` | Use `ActionSpec` or dynamic `(env) => ActionSpec[]` child builders |
| Topbar status widget / badge | `registries.topbarComponentRegistry.replace(...)` | Component extends `compatibility.Component<SpreadsheetChildEnv>` |

## Concrete Examples (Ví dụ mẫu dễ hiểu)

Xem các hướng dẫn từng bước đầy đủ trong `./examples/`:
1. **Thêm công thức mới `=WINBOX.YOUTUBE(...)`:** [01-custom-formula-youtube.md](./examples/01-custom-formula-youtube.md)
2. **Thêm nút thanh tiêu đề WinBox + Menu Topbar (`Dim 50%`):** [02-header-button-and-store-action.md](./examples/02-header-button-and-store-action.md)
3. **Luồng giao việc cho AI Agent & Skeleton tạo Plugin mới:** [03-end-to-end-prompt-walkthrough.md](./examples/03-end-to-end-prompt-walkthrough.md)

### Cheat-Sheet Nhanh: ❌ Sai vs ✅ Đúng

1. **`SpreadsheetStore` mutator (bắt buộc trả về `void`):**
   ```ts
   // ❌ Sai: proxifyStoreMutation ép mọi mutator trả về undefined
   toggleDim(id: string): boolean { return (this.dimmed = !this.dimmed); }
   // ✅ Đúng: mutator trả void, đọc lại qua getter backed by owl.proxy
   toggleDim(id: string): void { const w = this.state.windows.find((x) => x.id === id); if (w) w.dimmed = !w.dimmed; }
   ```
2. **Custom Formula `compute` + Link có dấu ngoặc `(` `)`:**
   ```ts
   // ❌ Sai: nhận Maybe<FunctionResultObject> và tự ghép chuỗi `[${title}](winbox://...)`
   // ✅ Đúng: nhận Arg + asScalar(), sanitizeLinkLabel() và buildWinBoxUrl()
   compute(url: Arg, title: Arg): FunctionResultObject {
     const label = sanitizeLinkLabel(helpers.toString(asScalar(title)) || "Open");
     return { value: links.markdownLink(label, buildWinBoxUrl({ url: helpers.toString(asScalar(url)), title: label })) };
   }
   ```
3. **Click icon trong ô (`iconsOnCellRegistry` chạy lúc `pointerdown`):**
   ```ts
   // ❌ Sai: mở WinBox ngay trong onClick -> kẹt kéo chọn vùng (startDnd) trên lưới
   // ✅ Đúng: trì hoãn qua runAfterPointerRelease() trong src/pointer_guard.ts
   onClick: (pos, env) => {
     runAfterPointerRelease(() => openCellInWinBox(env, pos));
   }
   ```

## Standard Implementation & Verification Workflow

1. **Read the relevant reference file(s)** from `./references/` before editing `winbox-plugin/src/`.
2. **Maintain idempotent installation**: register everything via `.replace(key, ...)` in `installWinBoxPlugin()` and clean up via `.remove(key)` in `uninstallWinBoxPlugin()`.
3. **Respect pointer/drag isolation**:
   - Any action triggered from `iconsOnCellRegistry` (`pointerdown`) that opens an overlay/iframe MUST call `runAfterPointerRelease(...)` (`src/pointer_guard.ts`).
   - Any WinBox header control or Topbar button MUST stop `mousedown` / `pointerdown` propagation so it never triggers `.wb-drag` or grid drag.
4. **Verify after every code change** from `winbox-plugin/`:
   ```bash
   npm run typecheck
   npm test
   npm run build:static
   ```
5. **Confirm outputs**:
   - `tsc --noEmit` exits `0`.
   - All Vitest tests pass (`tests/winbox_plugin.test.ts`).
   - Both `dist/` (`winbox-plugin.iife.js` stays external to `winbox`, `winbox-plugin.css` includes modal override) and `dist-static/` rebuild cleanly.
