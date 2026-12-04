# @o-spreadsheet/winbox-plugin

Floating HTML5 window manager plugin for [`@odoo/o-spreadsheet`](https://github.com/odoo/o-spreadsheet) powered by [WinBox.js](https://nextapps-de.github.io/winbox/).

Allows spreadsheet cells, `=HYPERLINK(...)`, and dedicated `=WINBOX(...)` / `=WINBOX.HTML(...)` formulas to open external web apps, dashboards, maps, or dynamic HTML views directly in draggable, resizable, pinnable WinBox windows above the sheet — without leaving the spreadsheet or persisting UI window state in the workbook file.

## Features

- **Formula functions**:
  - `=WINBOX(url, [label], [width], [height], [options])`
  - `=WINBOX.HTML(html, [title], [width], [height], [options])`
  - Option flags: `modal`, `max`, `min`, `fullscreen`, `split-right`, `split-left`, `split-top`, `split-bottom`, `new`, `bg=#hex`
- **Cell Link Interception**:
  - Plain URLs, Markdown links, and `=HYPERLINK(...)` open inside WinBox (middle-click / `Ctrl+Click` still opens in a new browser tab).
  - Toggleable from **Windows -> Open Cell Web Links in WinBox**.
- **In-Cell Window Icon & Context Menu**:
  - Displays a compact window icon on link cells for 1-click launch.
  - Right-click menu items: **Open in WinBox**, **Open in WinBox (Split Right)**, **Open Link in New Tab**.
- **Topbar Window Manager**:
  - **Windows** menu (`Open URL / HTML in WinBox…`, `Tile Windows`, `Cascade Windows`, `Minimize All`, `Restore All`, `Close All Windows`, and live active window list).
  - Topbar badge showing open window count with quick tile/restore & close-all actions.
- **WinBox Header Custom Controls**:
  - Reload iframe (`wb-ctrl-reload`), Open in new tab (`wb-ctrl-external`), Pin on top (`wb-ctrl-pin`), Jump to source cell (`wb-ctrl-locate`).
- **Transient State Only**:
  - Managed in `WinBoxStore` (`SpreadsheetStore`) + `WinBoxUIPlugin` (`UIPlugin`), automatically disposed when the spreadsheet unmounts.

## Documentation

- [Technical Specification](./docs/SPECIFICATION.md) — Architecture, `winbox://` URL protocol, formula specs, registries, and pointer-drag isolation.
- [API Reference](./docs/API_REFERENCE.md) — Public TypeScript types, `WinBoxStore`, `WinBoxUIPlugin`, helper functions, and CSS classes.
- [User & Integration Guide](./docs/USER_AND_INTEGRATION_GUIDE.md) — ESM / IIFE setup, formula cookbook, and troubleshooting (`WorkbookData.version`, Material Symbols font, iframe CSP).
- [Learning by Examples (Tiếng Việt)](./docs/examples.md) — Step-by-step tutorials from basic HTML/formula usage to building custom formulas, context menus, and store actions.
- [AI Agent Rules & Skill](../docs/AGENTS.md) · [Agent Prompts](../docs/AGENT_PROMPTS.md) · [Skill (`o-spreadsheet-winbox-dev`)](../docs/skills/o-spreadsheet-winbox-dev/SKILL.md) — Pre-digested knowledge base for AI coding agents.

## Usage

### ESM / Bundler

```ts
import { Model, Spreadsheet } from "@odoo/o-spreadsheet";
import { installWinBoxPlugin } from "@o-spreadsheet/winbox-plugin";
import "@o-spreadsheet/winbox-plugin/style.css";

installWinBoxPlugin({
  interceptWebLinks: true,
  reuseWindowByUrl: true,
  showCellIcon: "all",
  defaultWidth: 820,
  defaultHeight: 540,
  constrainToSheet: true,
});
```

### Static Web + Native JS Modules (`<script type="importmap">` + `<script type="module">`)

No Node.js server or bundler required at deploy time. `npm run build` outputs separated browser ES Modules (`dist/winbox.esm.js` and `dist/winbox-plugin.esm.js`):

```html
<link rel="stylesheet" href="./vendor/o_spreadsheet.css" />
<link rel="stylesheet" href="./vendor/winbox-plugin.css" />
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
<script type="module">
  import { installWinBoxPlugin } from "@o-spreadsheet/winbox-plugin";
  installWinBoxPlugin({ showCellIcon: "all" });
</script>
```

To generate a self-contained static website folder (`dist-static/`) using native ES Modules ready to upload to Nginx, Apache, GitHub Pages, Cloudflare Pages, or S3:

```bash
npm run build:static
```

Legacy `<script>` IIFE bundle (`dist/winbox-plugin.iife.js`, still separated from `winbox.bundle.min.js`) is also built for non-module environments. See [User & Integration Guide](./docs/USER_AND_INTEGRATION_GUIDE.md).

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
npm run build:static
npm run demo
```
