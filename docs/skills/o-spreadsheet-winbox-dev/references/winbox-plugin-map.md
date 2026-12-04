# `@o-spreadsheet/winbox-plugin` — Module Map & Build Pipeline

Concise map of `winbox-plugin/` so you can jump straight to the right file without exploratory searches.

---

## 1. Source Modules (`winbox-plugin/src/`)

| File | Responsibility |
| --- | --- |
| `src/index.ts` | Public barrel exports for ESM/CJS/IIFE and TypeScript declarations |
| `src/types.ts` | `WinBoxPluginOptions`, `WinBoxWindowOptions`, `WinBoxManagedWindow`, `WinBoxInstance`, `WinBoxConstructor`, derived `SpreadsheetChildEnv` |
| `src/winbox.d.ts` | Ambient TS module declaration for `"winbox/src/js/winbox.js"` |
| `src/winbox_loader.ts` | Resolves `WinBox` constructor: `customWinBoxConstructor` -> `globalThis.WinBox` -> `"winbox/src/js/winbox.js"` |
| `src/url_scheme.ts` | `winbox://open?...` builder/parser (`(`->`%28`, `)`->`%29`), `sanitizeLinkLabel`, `applyOptionFlags`, `formatWinBoxUrlRepresentation`, `withHttps` |
| `src/pointer_guard.ts` | Global capture pointer tracker (`wb-sheet-pointer-active`), `cancelSpreadsheetPointerDrag()` (WeakSet-tagged synthetic `pointerup`), `runAfterPointerRelease(fn)` (`12px` drag threshold) |
| `src/winbox_layout.ts` | Pure layout & geometry helpers: `WorkspaceBounds`, `WindowRect`, `resolveDimension`, `getWorkspaceBounds`, `computeSplitRect`, `computeInitialWindowRect`, `computeTileRects`, `computeCascadeRects` |
| `src/winbox_dom.ts` | WinBox DOM helpers & UI builders: `escapeHtml`, `getWinBoxDomElement` (`window \|\| dom`), `isolateHeaderControls`, `attachWinBoxControls`, `openWinBoxLauncherDialog` |
| `src/winbox_store.ts` | `WinBoxStore extends stores.SpreadsheetStore`: `owl.proxy` reactive state, `Map<string, WinBoxInstance>`, `openWindow`, `openFromUrl`, `openLauncherDialog`, `tileWindows`, `cascadeWindows`, `minimizeAll`, `restoreAll`, `togglePinWindow`, `syncTheme` |
| `src/winbox_ui_plugin.ts` | `WinBoxUIPlugin extends UIPlugin`: `isWinBoxPluginInstalled()`, `getCellWinBoxOptions(position)` |
| `src/functions.ts` | `WINBOX_FUNCTION` (`=WINBOX`) & `WINBOX_HTML_FUNCTION` (`=WINBOX.HTML`) |
| `src/components/topbar_badge.ts` | `WinBoxTopbarBadge` Owl component (`compatibility.Component`) showing open window count + Tile/Restore & Close All |
| `src/menus_and_icons.ts` | `installWinBoxPlugin()` & `uninstallWinBoxPlugin()` registering all 12 extension points |
| `src/styles/winbox_plugin.css` | Popover z-index (`9999`), iframe pointer-events lock, `.wb-header` flex layout, Bootstrap `.modal` override, dark/light themes, custom control SVG icons, launcher form |

---

## 2. Build & Static Packaging (`winbox-plugin/scripts/`)

### `scripts/build.mjs` (`npm run build`)
1. Runs `tsc --emitDeclarationOnly` -> `dist/*.d.ts`.
2. Builds `dist/index.esm.js` (`external: ["@odoo/o-spreadsheet", "@odoo/owl", "winbox/src/js/winbox.js"]`) for bundlers.
3. Builds `dist/index.cjs` (`external: ["@odoo/o-spreadsheet", "@odoo/owl", "winbox/src/js/winbox.js"]`).
4. Builds `dist/winbox.esm.js` (standalone minified browser ES Module of `winbox/src/js/winbox.js`, `export default WinBox`, ~10 KB).
5. Builds `dist/winbox-plugin.esm.js` (minified browser ES Module rewriting `winbox/src/js/winbox.js` -> external bare `"winbox"`, plus external `@odoo/owl` and `@odoo/o-spreadsheet`, ready for `<script type="importmap">`).
6. Builds `dist/winbox-plugin.iife.js` (minified IIFE fallback, `globalName: "o_spreadsheet_winbox"`, mapping `@odoo/o-spreadsheet` -> `globalThis.o_spreadsheet`, `@odoo/owl` -> `globalThis.owl`, and `winbox*` -> `globalThis.WinBox || {}` — **WinBox.js is externalized, NOT bundled**).
7. Concatenates & minifies `node_modules/winbox/dist/css/winbox.min.css` + `src/styles/winbox_plugin.css` -> `dist/winbox-plugin.css`.

### `scripts/build_static.mjs` (`npm run build:static`)
- Runs `npm run build` and populates `dist-static/` (`index.html`, `app.js`, `demo_data.js`, `vendor/*`) as a pure **Static Web + Native ES Module** site (`<script type="importmap">` + `<script type="module">`) with zero `node_modules` dependency.
- Generates `dist-static/vendor/o_spreadsheet_templates.js` (`export default "...xml..."`) and copies `demo/demo_data.mjs` -> `dist-static/demo_data.js` using `.js` extensions so all static hosts serve `application/javascript`.
- Uses `fs.mkdirSync(..., { recursive: true })`, cleans stale legacy IIFE/XML vendor files, and overwrites files in-place (no `rmSync` on `dist-static` root) to avoid Windows `EPERM` when an editor or browser holds a handle.

---

## 3. Testing (`winbox-plugin/tests/winbox_plugin.test.ts`)

- Uses **Vitest** + **JSDOM** (`npm test`), injecting `MockWinBox` via `installWinBoxPlugin({ winboxConstructor: MockWinBox })`.
- `MockWinBox` mirrors both `this.dom` and `this.window`, `.wb-header > .wb-control > .wb-close`, and `addControl`.
- Current 9 test cases cover:
  1. Idempotent install / clean uninstall & `WinBoxUIPlugin` getter
  2. `winbox://` encoding/decoding with parentheses & multiline HTML
  3. `=WINBOX()` & `=WINBOX.HTML()` evaluation + `DependencyContainer.dispose()` cleanup
  4. `http(s)://` / `=HYPERLINK()` interception, URL reuse, middle-click & toggle fallback
  5. Custom controls (`pin`, `locate`, `reload`), `UPDATE_COLOR_SCHEME` dark mode sync, `minimizeAll`/`tileWindows`, `close()`
  6. `pointerdown` cell-icon click cancelling `startDnd`, `12px` drag threshold, `wb-sheet-pointer-active`
  7. `.wb-control` `mousedown`/`pointerdown` propagation isolation
  8. Modal (`C8`) & non-modal (`C4`) coexistence for the same URL
  9. `split-right` preservation via `iconsOnCellRegistry` + bundle-style `instance.window` (`dom = undefined`)
