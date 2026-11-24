import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

// 1. Emit TypeScript declaration files
const tscBin = path.join(rootDir, "node_modules", "typescript", "bin", "tsc");
execFileSync(process.execPath, [tscBin, "--emitDeclarationOnly"], {
  cwd: rootDir,
  stdio: "inherit",
});

// 2. Build ESM bundle
await esbuild.build({
  entryPoints: [path.join(rootDir, "src", "index.ts")],
  outfile: path.join(distDir, "index.esm.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  sourcemap: true,
  external: ["@odoo/o-spreadsheet", "@odoo/owl", "winbox/src/js/winbox.js"],
});

// 3. Build CJS bundle
await esbuild.build({
  entryPoints: [path.join(rootDir, "src", "index.ts")],
  outfile: path.join(distDir, "index.cjs"),
  bundle: true,
  format: "cjs",
  platform: "browser",
  target: ["es2022"],
  sourcemap: true,
  external: ["@odoo/o-spreadsheet", "@odoo/owl"],
});

// 4. Build browser IIFE bundle (maps peer deps to globals and bundles winbox)
const globalExternalsPlugin = {
  name: "global-externals",
  setup(build) {
    build.onResolve({ filter: /^@odoo\/o-spreadsheet$/ }, () => ({
      path: "@odoo/o-spreadsheet",
      namespace: "global-external",
    }));
    build.onResolve({ filter: /^@odoo\/owl$/ }, () => ({
      path: "@odoo/owl",
      namespace: "global-external",
    }));
    build.onLoad({ filter: /.*/, namespace: "global-external" }, (args) => {
      if (args.path === "@odoo/o-spreadsheet") {
        return { contents: "module.exports = globalThis.o_spreadsheet;", loader: "js" };
      }
      if (args.path === "@odoo/owl") {
        return { contents: "module.exports = globalThis.owl;", loader: "js" };
      }
      return undefined;
    });
  },
};

await esbuild.build({
  entryPoints: [path.join(rootDir, "src", "index.ts")],
  outfile: path.join(distDir, "winbox-plugin.iife.js"),
  bundle: true,
  format: "iife",
  globalName: "o_spreadsheet_winbox",
  platform: "browser",
  target: ["es2022"],
  sourcemap: true,
  plugins: [globalExternalsPlugin],
});

// 5. Bundle CSS (WinBox base CSS + plugin CSS)
const winboxCss = fs.readFileSync(
  path.join(rootDir, "node_modules", "winbox", "dist", "css", "winbox.min.css"),
  "utf8"
);
const pluginCss = fs.readFileSync(
  path.join(rootDir, "src", "styles", "winbox_plugin.css"),
  "utf8"
);
fs.writeFileSync(path.join(distDir, "winbox-plugin.css"), `${winboxCss}\n\n${pluginCss}`, "utf8");

console.log("Built @o-spreadsheet/winbox-plugin into", distDir);
