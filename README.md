# o-spreadsheet + WinBox Plugin

[![o-spreadsheet](https://img.shields.io/badge/%40odoo%2Fo--spreadsheet-20.x-blue)](https://github.com/odoo/o-spreadsheet)
[![WinBox.js](https://img.shields.io/badge/WinBox.js-0.2.82-0050ff)](https://nextapps-de.github.io/winbox/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6)](https://www.typescriptlang.org/)
[![Static Web Ready](https://img.shields.io/badge/Deployment-ESM%20%7C%20IIFE%20%7C%20Static%20Web-16a34a)](./winbox-plugin/dist-static/index.html)

Floating HTML5 window manager plugin ([`@o-spreadsheet/winbox-plugin`](./winbox-plugin/README.md)) for [`@odoo/o-spreadsheet`](https://github.com/odoo/o-spreadsheet), powered by [WinBox.js](https://nextapps-de.github.io/winbox/).

Turn spreadsheet cells, `=HYPERLINK(...)`, and dedicated `=WINBOX(...)` / `=WINBOX.HTML(...)` formulas into draggable, resizable, pinnable floating windows right inside the spreadsheet workspace — with zero server dependency and zero pollution of workbook JSON data.

---

## Repository Structure

| Directory | Description |
| --- | --- |
| [`winbox-plugin/`](./winbox-plugin/) | Standalone `@o-spreadsheet/winbox-plugin` package (TypeScript source, Vitest suite, ESM/CJS/IIFE/CSS builds, static web bundle & documentation) |
| [`source/`](./source/) | Upstream `@odoo/o-spreadsheet` (`20.0`) reference source |
| [`winbox/`](./winbox/) | Upstream `nextapps-de/winbox` reference source |

---

## Key Features

- **Custom Spreadsheet Formulas**
  - `=WINBOX(url, [link_label], [width], [height], [options])`
  - `=WINBOX.HTML(html, [title], [width], [height], [options])`
  - Option flags: `modal`, `max`, `min`, `fullscreen`, `split-right`, `split-left`, `split-top`, `split-bottom`, `new`, `bg=#hex`
- **Automatic Cell Link Interception**
  - Plain `http(s)://` URLs, Markdown links, and `=HYPERLINK(...)` open directly inside WinBox windows (`Ctrl+Click` or middle-click still opens in a new browser tab).
- **Window Management & Sheet Integration**
  - In-cell launch icon (`iconsOnCellRegistry`) and right-click context menu (**Open in WinBox**, **Open in WinBox (Split Right)**, **Open Link in New Tab**).
  - Topbar **Windows** menu (`Open URL / HTML in WinBox…`, `Tile Windows`, `Cascade Windows`, `Minimize All`, `Restore All`, `Close All Windows`, live window list) and topbar window counter badge.
  - Custom WinBox header controls: Reload (`wb-ctrl-reload`), Open in Browser Tab (`wb-ctrl-external`), Pin on Top (`wb-ctrl-pin`), Jump to Source Cell (`wb-ctrl-locate`).
  - Automatic Dark/Light theme sync (`UPDATE_COLOR_SCHEME`) and pointer/drag isolation between `o-spreadsheet` grid selection and WinBox iframes/controls.
- **Transient UI State Only**
  - Built on `WinBoxStore` (`SpreadsheetStore`) + `WinBoxUIPlugin` (`UIPlugin`) — window state lives only for the active UI session and never mutates exported workbook files.
- **Static Web & Offline Ready**
  - Generates a self-contained static bundle (`winbox-plugin/dist-static/`) that runs on Nginx, Apache, GitHub Pages, S3, IIS, or directly via `file://` without Node.js.

---

## Quick Start

### 1. Run Local Demo & Tests

```bash
cd winbox-plugin
npm install
npm run typecheck
npm test
npm run demo
```

Then open `http://127.0.0.1:4173/demo/` in your browser.

### 2. Build Static Web Bundle (No Node.js Server Required)

```bash
cd winbox-plugin
npm run build:static
```

Upload the generated [`winbox-plugin/dist-static/`](./winbox-plugin/dist-static/) directory to any static host (Nginx, GitHub Pages, S3, Cloudflare Pages) or open `winbox-plugin/dist-static/index.html` directly via `file://`.

### 3. Use in ESM / Bundler Projects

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

### 4. Use in Browser `<script>` (IIFE)

```html
<link rel="stylesheet" href="./o_spreadsheet.css" />
<link rel="stylesheet" href="./winbox-plugin.css" />

<script defer src="./owl.iife.js"></script>
<script defer src="./o_spreadsheet.iife.js"></script>
<script defer src="./winbox.bundle.min.js"></script>
<script defer src="./winbox-plugin.iife.js"></script>
<script>
  window.addEventListener("DOMContentLoaded", () => {
    o_spreadsheet_winbox.installWinBoxPlugin({ showCellIcon: "all" });
  });
</script>
```

---

## Formula Cookbook

| Use Case | Formula / Cell Value |
| --- | --- |
| Direct URL | `https://nextapps-de.github.io/winbox/` |
| Dynamic `=HYPERLINK` | `=HYPERLINK("https://en.m.wikipedia.org/wiki/" & B5, "Wikipedia: " & B5)` |
| Sized WinBox Window | `=WINBOX(B6, "Hanoi Map (900x600)", 900, 600)` |
| Split-Right Workspace | `=WINBOX(B7, "Split Right: VisiCalc", 600, 500, "split-right")` |
| Modal Dialog | `=WINBOX(B8, "WinBox Docs (Modal)", 760, 520, "modal")` |
| Live HTML KPI Card | `=WINBOX.HTML("<div style='padding:20px'><h2>Total: $" & TEXT(B14, "#,##0") & "</h2></div>", "Open KPI Card", 440, 260)` |

---

## Documentation

- [Plugin Package README](./winbox-plugin/README.md)
- [Technical Specification](./winbox-plugin/docs/SPECIFICATION.md) — Architecture, `winbox://` URL protocol, formula specs, registries, and pointer-drag isolation
- [API Reference](./winbox-plugin/docs/API_REFERENCE.md) — TypeScript types, `WinBoxStore`, `WinBoxUIPlugin`, helper functions, and CSS classes
- [User & Integration Guide](./winbox-plugin/docs/USER_AND_INTEGRATION_GUIDE.md) — ESM, IIFE, Static Web (Nginx/CDN/`file://`), formula cookbook, and troubleshooting
- [AI Agent Rules & Prompts](./docs/AGENTS.md) · [Prompt Templates](./docs/AGENT_PROMPTS.md) · [Agent Skill (`o-spreadsheet-winbox-dev`)](./docs/skills/o-spreadsheet-winbox-dev/SKILL.md) — Pre-digested architecture & gotchas so AI agents can work immediately without scanning `source/` or `winbox/`

---

## License

- `@o-spreadsheet/winbox-plugin` & `@odoo/o-spreadsheet`: `LGPL-3.0-or-later`
- `WinBox.js`: `Apache-2.0`
