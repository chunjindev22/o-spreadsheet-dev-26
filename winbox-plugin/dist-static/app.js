(function () {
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
          C14: "=WINBOX.HTML(\"<div style='font-family:system-ui;padding:20px'><h2 style='margin-top:0'>Revenue Summary</h2><p>Q1–Q3 Total: <strong>$\" & TEXT(B14, \"#,##0\") & \"</strong></p><p>Average Quarter: <strong>$\" & TEXT(AVERAGE(B11:B13), \"#,##0\") & \"</strong></p></div>\", \"Open KPI Card\", 440, 260)",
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

  WinBoxStaticApp.template = xml/* xml */ `
    <div class="w-100 h-100">
      <Spreadsheet model="this.model"/>
    </div>
  `;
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
