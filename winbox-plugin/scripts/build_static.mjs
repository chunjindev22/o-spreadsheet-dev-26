import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "dist-static");
const vendorDir = path.join(outDir, "vendor");

fs.mkdirSync(vendorDir, { recursive: true });

// Remove legacy IIFE / raw XML artifacts from earlier builds if present
const staleVendorFiles = [
  "owl.iife.js",
  "o_spreadsheet.iife.js",
  "winbox.bundle.min.js",
  "winbox-plugin.iife.js",
  "o_spreadsheet.xml",
];
for (const filename of staleVendorFiles) {
  const filePath = path.join(vendorDir, filename);
  if (fs.existsSync(filePath)) {
    fs.rmSync(filePath, { force: true });
  }
}

const filesToCopy = [
  [
    path.join(rootDir, "node_modules", "bootstrap", "dist", "css", "bootstrap.min.css"),
    path.join(vendorDir, "bootstrap.min.css"),
  ],
  [
    path.join(rootDir, "node_modules", "@odoo", "owl", "dist", "owl.es.js"),
    path.join(vendorDir, "owl.es.js"),
  ],
  [
    path.join(rootDir, "node_modules", "@odoo", "o-spreadsheet", "dist", "o_spreadsheet.css"),
    path.join(vendorDir, "o_spreadsheet.css"),
  ],
  [
    path.join(rootDir, "node_modules", "@odoo", "o-spreadsheet", "dist", "o_spreadsheet.esm.js"),
    path.join(vendorDir, "o_spreadsheet.esm.js"),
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
    path.join(rootDir, "dist", "winbox.esm.js"),
    path.join(vendorDir, "winbox.esm.js"),
  ],
  [
    path.join(rootDir, "dist", "winbox-plugin.css"),
    path.join(vendorDir, "winbox-plugin.css"),
  ],
  [
    path.join(rootDir, "dist", "winbox-plugin.esm.js"),
    path.join(vendorDir, "winbox-plugin.esm.js"),
  ],
  [
    path.join(rootDir, "demo", "demo_data.mjs"),
    path.join(outDir, "demo_data.js"),
  ],
];

for (const [src, dest] of filesToCopy) {
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required build asset: ${src}. Run "npm run build" first.`);
  }
  fs.copyFileSync(src, dest);
}

// Pre-bundle XML templates as a native ES module (.js so every static host serves application/javascript)
const xmlContent = fs.readFileSync(
  path.join(rootDir, "node_modules", "@odoo", "o-spreadsheet", "dist", "o_spreadsheet.xml"),
  "utf8"
);
fs.writeFileSync(
  path.join(vendorDir, "o_spreadsheet_templates.js"),
  `export default ${JSON.stringify(xmlContent)};\n`,
  "utf8"
);

const indexHtml = `<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>o-spreadsheet + WinBox (Static Web — JS Module)</title>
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
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./app.js"></script>
  </body>
</html>
`;

const appJs = `import { xml, whenReady, markRaw } from "@odoo/owl";
import { Spreadsheet, Model, helpers, compatibility } from "@odoo/o-spreadsheet";
import { installWinBoxPlugin } from "@o-spreadsheet/winbox-plugin";
import templates from "./vendor/o_spreadsheet_templates.js";
import { createDemoWorkbookBody } from "./demo_data.js";

const { Component, App } = compatibility;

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
  ...createDemoWorkbookBody("WinBox Plugin (Static Web — JS Module)"),
};

class WinBoxStaticApp extends Component {
  setup() {
    this.model = markRaw(new Model(DEMO_DATA, { mode: "normal" }));
    window.__WINBOX_DEMO_MODEL__ = this.model;
  }
}

WinBoxStaticApp.template = xml/* xml */ \`
  <div class="w-100 h-100">
    <Spreadsheet model="this.model"/>
  </div>
\`;
WinBoxStaticApp.components = { Spreadsheet };
WinBoxStaticApp.props = {};

whenReady(() => {
  const app = new App({ dev: false, templates });
  const root = app.createRoot(WinBoxStaticApp);
  root.mount(document.getElementById("app"));
});
`;

fs.writeFileSync(path.join(outDir, "index.html"), indexHtml, "utf8");
fs.writeFileSync(path.join(outDir, "app.js"), appJs, "utf8");

console.log("Built standalone static web (ES Module) bundle into", outDir);
