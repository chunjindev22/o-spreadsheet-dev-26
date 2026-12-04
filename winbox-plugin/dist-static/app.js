import { xml, whenReady, markRaw } from "@odoo/owl";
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

WinBoxStaticApp.template = xml/* xml */ `
  <div class="w-100 h-100">
    <Spreadsheet model="this.model"/>
  </div>
`;
WinBoxStaticApp.components = { Spreadsheet };
WinBoxStaticApp.props = {};

whenReady(() => {
  const app = new App({ dev: false, templates });
  const root = app.createRoot(WinBoxStaticApp);
  root.mount(document.getElementById("app"));
});
