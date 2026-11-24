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

### Browser `<script>` (IIFE) / Static Web (No Node.js Server)

Include `winbox-plugin.css` and `winbox-plugin.iife.js` after `owl.iife.js` and `o_spreadsheet.iife.js`, then call:

```js
o_spreadsheet_winbox.installWinBoxPlugin({ showCellIcon: "all" });
```

To generate a self-contained static website folder (`dist-static/`) ready to upload to Nginx, Apache, GitHub Pages, S3, or open offline via `file://` without any Node.js server:

```bash
npm run build:static
```

See [User & Integration Guide — Static Web](./docs/USER_AND_INTEGRATION_GUIDE.md#13-tri%E1%BB%83n-khai-web-t%C4%A9nh-static-web--kh%C3%B4ng-d%C3%B9ng-nodejs-server) for Nginx/CDN/offline snippets.

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
npm run build:static
npm run demo
```
