import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "dist-static");
const vendorDir = path.join(outDir, "vendor");

fs.mkdirSync(vendorDir, { recursive: true });

const filesToCopy = [
  [
    path.join(rootDir, "node_modules", "bootstrap", "dist", "css", "bootstrap.min.css"),
    path.join(vendorDir, "bootstrap.min.css"),
  ],
  [
    path.join(rootDir, "node_modules", "@odoo", "owl", "dist", "owl.iife.js"),
    path.join(vendorDir, "owl.iife.js"),
  ],
  [
    path.join(rootDir, "node_modules", "@odoo", "o-spreadsheet", "dist", "o_spreadsheet.css"),
    path.join(vendorDir, "o_spreadsheet.css"),
  ],
  [
    path.join(rootDir, "node_modules", "@odoo", "o-spreadsheet", "dist", "o_spreadsheet.iife.js"),
    path.join(vendorDir, "o_spreadsheet.iife.js"),
  ],
  [
    path.join(rootDir, "node_modules", "@odoo", "o-spreadsheet", "dist", "o_spreadsheet.xml"),
    path.join(vendorDir, "o_spreadsheet.xml"),
  ],
  [
    path.join(rootDir, "demo", "assets", "material_symbols_outlined.css"),
    path.join(vendorDir, "material_symbols_outlined.css"),
  ],
  [
    path.join(rootDir, "demo", "assets", "material_symbols_outlined_subset.woff2"),
    path.join(vendorDir, "material_symbols_outlined_subset.woff2"),
  ],
  [
    path.join(rootDir, "node_modules", "winbox", "dist", "winbox.bundle.min.js"),
    path.join(vendorDir, "winbox.bundle.min.js"),
  ],
  [
    path.join(rootDir, "dist", "winbox-plugin.css"),
    path.join(vendorDir, "winbox-plugin.css"),
  ],
  [
    path.join(rootDir, "dist", "winbox-plugin.iife.js"),
    path.join(vendorDir, "winbox-plugin.iife.js"),
  ],
];

for (const [src, dest] of filesToCopy) {
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required build asset: ${src}. Run "npm run build" first.`);
  }
  fs.copyFileSync(src, dest);
}

// Pre-bundle XML templates into a classic JS global so file:// works without fetch()
const xmlContent = fs.readFileSync(
  path.join(rootDir, "node_modules", "@odoo", "o-spreadsheet", "dist", "o_spreadsheet.xml"),
  "utf8"
);
fs.writeFileSync(
  path.join(vendorDir, "o_spreadsheet_templates.js"),
  `window.O_SPREADSHEET_TEMPLATES = ${JSON.stringify(xmlContent)};\n`,
  "utf8"
);

const indexHtml = `<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>o-spreadsheet + WinBox (Static Web)</title>
    <link
      rel="icon"
      type="image/svg+xml"
      href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%232563eb'/%3E%3Crect x='4' y='5' width='16' height='14' rx='2' fill='none' stroke='%23fff' stroke-width='2'/%3E%3Cline x1='4' y1='10' x2='20' y2='10' stroke='%23fff' stroke-width='2'/%3E%3C/svg%3E"
    />
    <link rel="stylesheet" href="./vendor/bootstrap.min.css" />
    <link rel="stylesheet" href="./vendor/o_spreadsheet.css" />
    <link rel="stylesheet" href="./vendor/material_symbols_outlined.css" />
    <link rel="stylesheet" href="./vendor/winbox-plugin.css" />
    <style>
      html,
      body,
      #app {
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
        overflow: hidden;
      }
    </style>
  </head>
  <body>
    <div id="app"></div>
    <script defer src="./vendor/owl.iife.js"></script>
    <script defer src="./vendor/o_spreadsheet.iife.js"></script>
    <script defer src="./vendor/o_spreadsheet_templates.js"></script>
    <script defer src="./vendor/winbox.bundle.min.js"></script>
    <script defer src="./vendor/winbox-plugin.iife.js"></script>
    <script defer src="./app.js"></script>
  </body>
</html>
`;

const appJs = `(function () {
  const { xml, whenReady, markRaw } = owl;
  const { Spreadsheet, Model, helpers } = o_spreadsheet;
  const { Component, App } = o_spreadsheet.compatibility;
  const { installWinBoxPlugin } = o_spreadsheet_winbox;

  installWinBoxPlugin({
    interceptWebLinks: true,
    reuseWindowByUrl: true,
    showCellIcon: "all",
    defaultWidth: 860,
    defaultHeight: 560,
    constrainToSheet: true,
  });

  const DEMO_DATA = {
    version: helpers.createEmptyWorkbookData().version,
    sheets: [
      {
        id: "sheet1",
        name: "WinBox Apps",
        colNumber: 26,
        rowNumber: 100,
        cols: {
          0: { size: 220 },
          1: { size: 240 },
          2: { size: 260 },
          3: { size: 260 },
        },
        cells: {
          A1: "WinBox Plugin (Static Web)",
          A3: "Type",
          B3: "Input / Parameter",
          C3: "Clickable WinBox Link",
          D3: "Notes",
          A4: "1. Direct URL cell",
          B4: "https://nextapps-de.github.io/winbox/",
          C4: "https://nextapps-de.github.io/winbox/",
          D4: "Click link or cell icon to open in WinBox",
          A5: "2. HYPERLINK formula",
          B5: "Spreadsheet",
          C5: '=HYPERLINK("https://en.m.wikipedia.org/wiki/" & B5, "Wikipedia: " & B5)',
          D5: "Intercepted into WinBox automatically",
          A6: "3. WINBOX() custom size",
          B6: "https://www.openstreetmap.org/export/embed.html?bbox=105.75%2C20.98%2C105.90%2C21.08&layer=mapnik",
          C6: '=WINBOX(B6, "Hanoi Map (900x600)", 900, 600)',
          D6: "Floating WinBox window",
          A7: "4. WINBOX() Split Right",
          B7: "https://en.m.wikipedia.org/wiki/VisiCalc",
          C7: '=WINBOX(B7, "Split Right: VisiCalc", 600, 500, "split-right")',
          D7: "Docked to right half of sheet",
          A8: "5. WINBOX() Modal",
          B8: "https://nextapps-de.github.io/winbox/",
          C8: '=WINBOX(B8, "WinBox Docs (Modal)", 760, 520, "modal")',
          D8: "Centered modal overlay",
          A10: "Live Sheet Data -> HTML App",
          A11: "Q1 Revenue",
          B11: "125000",
          A12: "Q2 Revenue",
          B12: "148000",
          A13: "Q3 Revenue",
          B13: "162500",
          A14: "Total",
          B14: "=SUM(B11:B13)",
          C14: "=WINBOX.HTML(\\"<div style='font-family:system-ui;padding:20px'><h2 style='margin-top:0'>Revenue Summary</h2><p>Q1–Q3 Total: <strong>$\\" & TEXT(B14, \\"#,##0\\") & \\"</strong></p><p>Average Quarter: <strong>$\\" & TEXT(AVERAGE(B11:B13), \\"#,##0\\") & \\"</strong></p></div>\\", \\"Open KPI Card\\", 440, 260)",
          D14: "Generated dynamically from sheet cells",
        },
        styles: {
          A1: 1,
          A3: 2,
          B3: 2,
          C3: 2,
          D3: 2,
          A10: 2,
          A14: 2,
          B14: 2,
        },
      },
    ],
    styles: {
      1: { bold: true, fontSize: 16, textColor: "#1d4ed8" },
      2: { bold: true, fillColor: "#f1f5f9" },
    },
  };

  class WinBoxStaticApp extends Component {
    setup() {
      this.model = markRaw(new Model(DEMO_DATA, { mode: "normal" }));
      o_spreadsheet.__DEBUG__ = o_spreadsheet.__DEBUG__ || {};
      o_spreadsheet.__DEBUG__.model = this.model;
    }
  }

  WinBoxStaticApp.template = xml/* xml */ \`
    <div class="w-100 h-100">
      <Spreadsheet model="this.model"/>
    </div>
  \`;
  WinBoxStaticApp.components = { Spreadsheet };
  WinBoxStaticApp.props = {};

  async function bootstrap() {
    const templates =
      typeof window.O_SPREADSHEET_TEMPLATES === "string"
        ? window.O_SPREADSHEET_TEMPLATES
        : await (await fetch("./vendor/o_spreadsheet.xml")).text();

    const app = new App({ dev: false, templates });
    const root = app.createRoot(WinBoxStaticApp);
    root.mount(document.getElementById("app"));
  }

  whenReady(bootstrap);
})();
`;

fs.writeFileSync(path.join(outDir, "index.html"), indexHtml, "utf8");
fs.writeFileSync(path.join(outDir, "app.js"), appJs, "utf8");

console.log("Built standalone static web bundle into", outDir);
