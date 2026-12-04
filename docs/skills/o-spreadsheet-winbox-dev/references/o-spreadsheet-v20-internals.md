# `@odoo/o-spreadsheet` v20.0.7 — Pre-Digested Internals & Plugin Reference

This reference captures everything needed to build plugins against `@odoo/o-spreadsheet@20.0.7` and `@odoo/owl@3.0.0-alpha.50` without reading `source/`.

---

## 1. Public Package Entry Points (`@odoo/o-spreadsheet`)

All external plugins should import strictly from `@odoo/o-spreadsheet`:
- Classes / Constructors: `Model`, `Spreadsheet`, `CorePlugin`, `EvaluationPlugin`, `UIPlugin`, `Registry`
- Namespaces:
  - `registries`: `featurePluginRegistry`, `statefulUIPluginRegistry`, `corePluginRegistry`, `evaluationPluginRegistry`, `functionRegistry`, `urlRegistry`, `iconsOnCellRegistry`, `cellMenuRegistry`, `topbarMenuRegistry`, `topbarComponentRegistry`, `sidePanelRegistry`, `figureRegistry`, `cellPopoverRegistry`, `clickableCellRegistry`, `topBarToolBarRegistry`, etc.
  - `stores`: `SpreadsheetStore`, `DependencyContainer`, `ModelStore`, `NotificationStore`, `ViewportsStore`, `ZoomStore`, `SidePanelStore`, `globalStores`, `useStore`, `useLocalStore`, `useStoreProvider`
  - `helpers`: `arg`, `toString`, `toNumber`, `toBoolean`, `toXC`, `toCartesian`, `createEmptyWorkbookData`, `createEmptySheet`, `isDefined`, `isMatrix`, `deepCopy`, `UuidGenerator`, etc.
  - `links`: `openLink`, `urlRepresentation`, `isMarkdownLink`, `parseMarkdownLink`, `markdownLink`
  - `compatibility`: `{ Component, EnvPlugin, App }` (Owl 2 -> Owl 3 compat bridge)
- Constants & Types: `SPREADSHEET_DIMENSIONS`, `Command`, `CellPosition`, `Getters`, `AddFunctionDescription`, `Arg`, `FunctionResultObject`, `Maybe`, `isMatrix`.

### Deriving `SpreadsheetChildEnv` (Not Exported from Root)
`@odoo/o-spreadsheet@20.0.7` does not re-export `SpreadsheetChildEnv` from `dist/types/index.d.ts`. Derive it cleanly with TypeScript:
```ts
import { registries } from "@odoo/o-spreadsheet";

export type SpreadsheetChildEnv = Parameters<
  NonNullable<Parameters<typeof registries.topbarMenuRegistry.add>[1]["execute"]>
>[0];
```

---

## 2. Plugin Architecture & Store Engine

### 2.1 `UIPlugin` vs `CorePlugin` vs `SpreadsheetStore`
- **`UIPlugin`** (`featurePluginRegistry` or `statefulUIPluginRegistry`):
  - Exposes getters via `static getters = ["myGetter"] as const;` onto `model.getters`.
  - Receives `Getters` (read-only) and handles `Command`. Does NOT participate in `exportData()` / `exportXLSX()` or collaborative OT.
- **`SpreadsheetStore`** (`stores.globalStores`):
  - Auto-instantiated per `<Spreadsheet>` component via `useStoreProvider()`.
  - Automatically subscribes to `model.on("command-dispatched", this, this.handle)` and `model.on("command-finalized", this, this.finalize)`.
  - Register cleanup via `this.onDispose(() => ...)` — invoked when `<Spreadsheet>` unmounts or `DependencyContainer.dispose()` runs.

### 2.2 Critical Trap: `mutators` Return `undefined` via Proxy
`useStore()` and `env.getStore()` wrap stores with `proxifyStoreMutation(store, callback)`:
- **Every method listed in `mutators = [...] as const` returns `undefined` through the proxy** (unless it literally returns `"noStateChange"`).
- **Rule:** Keep all mutator methods `void` commands. Expose data via `get ...()` properties or query methods NOT listed in `mutators`.
- **Reactivity from external callbacks:** `owl.proxy(...)` tracks reads in Owl templates. Wrap mutable UI metadata (e.g., `private state = proxy({ windows: [] })`) so callbacks triggered outside `mutators` (such as WinBox native `onclose` / `onminimize` buttons) still re-render Owl components like `WinBoxTopbarBadge`.
- **Never proxy DOM/WinBox instances:** Keep `new Map<string, WinBoxInstance>()` outside `owl.proxy`.

---

## 3. Owl 3 (`3.0.0-alpha.50`) Compatibility

- Components mounted inside `<Spreadsheet>` (`topbarComponentRegistry`, `sidePanelRegistry`, root `<Spreadsheet>` wrapper) MUST extend `compatibility.Component<SpreadsheetChildEnv>` and use `compatibility.App`.
- Templates use `owl.xml`:
  - `t-on-click.stop="this.method"`
  - `t-on-pointerdown.stop.prevent=""`
- Reactive component/store state uses `owl.proxy(...)`; `Model` instances inside Owl components should be wrapped with `owl.markRaw(new Model(...))` so Owl does not deeply proxy `Model` internals.

---

## 4. Registry Contracts & Gotchas

### 4.1 `functionRegistry` (`=WINBOX`, `=WINBOX.HTML`)
- `compute` signature in `AddFunctionDescription`: `(this: EvalContext, ...args: Arg[]) => FunctionResultObject`.
- **`Arg` can be `Maybe<FunctionResultObject> | Matrix<FunctionResultObject>`**, NOT `Maybe<FunctionResultObject>`. Always unwrap scalars:
  ```ts
  const asScalar = (v: Arg): Maybe<FunctionResultObject> => (isMatrix(v) ? v[0]?.[0] : v);
  ```
- Set `isExported: false` for custom non-Excel functions so XLSX export handles fallback values safely.

### 4.2 `urlRegistry` & Markdown Link Parsing
- `o-spreadsheet` detects links via `MARKDOWN_LINK_REGEX = /^\[(.+)\]\((.+)\)$/`.
- **Gotcha 1 (Parentheses & Newlines):** Unescaped `(`, `)` inside URL/HTML or `\n` / `[` / `]` in labels breaks `MARKDOWN_LINK_REGEX` and throws `"Could not parse markdown link"` or breaks formula output.
  - Always encode `(` -> `%28` and `)` -> `%29` in query parameter values.
  - Sanitize labels (`[\r\n]+` -> `" "`, `[` -> `(`, `]` -> `)`).
- **Gotcha 2 (`sequence` priority):** `urlRegistry.getAll().sort((a, b) => a.sequence - b.sequence).find(spec => spec.match(url))`. Register custom schemes (`winbox://`) with negative sequence (e.g. `-10`) and web overrides with higher sequence (`10`).
- **Gotcha 3 (`LinkDisplay`):** Links with `isExternal: true` trigger Google favicon lookup (`https://www.google.com/s2/favicons?...`) in `LinkDisplay`; custom internal schemes like `winbox://` should set `isExternal: false`.

### 4.3 `iconsOnCellRegistry` & Canvas `ImageSVG`
- Callback returns `GridIcon | undefined`.
- `svg` / `hoverSvg` must be `ImageSVG` objects (rendered via `Path2D` on canvas):
  ```ts
  {
    name: "my_icon",
    width: 18,
    height: 18,
    paths: [{ path: "M...", fillColor: "#1d4ed8" }],
  }
  ```
- **Critical Pointer Trap:** `GridOverlay` executes `onClick` inside `onPointerDown` (`pointerdown`), right after `Grid.onCellClicked` starts `startDnd()` (`window` `pointermove` + `pointerup` capture listeners). If `onClick` opens a DOM overlay or `<iframe>` immediately, the user's `pointerup` never reaches `window`, leaving the sheet permanently stuck dragging cell selection. Always cancel `startDnd` and defer until real `pointerup`.

### 4.4 `cellMenuRegistry` & `topbarMenuRegistry`
- Supports static `children: ActionSpec[]` and dynamic `(env: SpreadsheetChildEnv) => ActionSpec[]` builders inside `children`.
- Prefer `.replace(key, spec)` on top-level entries for idempotency. (Note: `MenuItemRegistry.replaceChild` mutates its `path` array with `path.splice(0, 1)`, so pass a fresh array if ever calling `replaceChild`).
- Set `isReadonlyAllowed: true` and `isEnabledOnLockedSheet: true` for read/navigation UI actions.

---

## 5. Grid DOM, Z-Index Layers & Focus Management

- **Z-Index Hierarchy (`variables.css`):**
  - Grid overlay: `1`, Figures: `10`–`11`, Scrollbars: `15`, Grid composer: `20`, Topbar composer: `30`, Fullscreen chart: `34`, Popover / Context Menu (`.o-spreadsheet .o-popover`): `35`, Figure anchors/tooltips: `1000`–`1002`.
  - **Rule:** Override `.o-spreadsheet .o-popover { z-index: 9999 !important; }` in plugin CSS so menus and link popovers always sit above floating WinBox windows (`z-index: 10+` or pinned `5000`).
- **Workspace Bounds Selectors:**
  - Root: `.o-spreadsheet`
  - Top bar: `.o-spreadsheet-topbar-wrapper`
  - Bottom bar: `.o-spreadsheet-bottombar-wrapper`
- **Focus Steal:** `Spreadsheet` checks on layout effect: if `!el.contains(document.activeElement) && document.activeElement?.contains(el)`, it refocuses the grid. Elements appended to `document.body` outside `.o-spreadsheet` (like WinBox windows) do not trigger grid focus stealing.

---

## 6. Workbook Data & Packaging Gotchas

1. **`WorkbookData.version` Trap:**
   - **Never pass integer `version: 20`!** `o-spreadsheet` maps numeric `version` through `LEGACY_VERSION_MAPPING` (`20 -> "18.0.2"`) and runs migration `"18.1.1"` (`sheet.cells[xc] = cell.content`), wiping all string cells to `undefined`.
   - **Fix:** Omit `version` or use `helpers.createEmptyWorkbookData().version`.
2. **Missing Icon Font in `@odoo/o-spreadsheet@20.0.7` npm package:**
   - `dist/material_symbols_outlined.css` references `./material_symbols_outlined_subset.woff2`, which is not included in npm `dist/`. Copy it from `source/icons/material_symbols_outlined_subset.woff2` (already cached in `winbox-plugin/demo/assets/`).
3. **JSDOM Unit Test Requirements (`vitest`):**
   - Before importing `@odoo/o-spreadsheet` when `globalThis.window` is assigned, set `dom.window.requestAnimationFrame = () => 0` and expose `window`, `document`, `HTMLElement`, `HTMLFormElement`, `Node`, `MouseEvent`, and a `ResizeObserver` stub.
