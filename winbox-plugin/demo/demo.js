import { xml, whenReady, markRaw } from "@odoo/owl";
import { Spreadsheet, Model, helpers, compatibility } from "@odoo/o-spreadsheet";
import { installWinBoxPlugin } from "@o-spreadsheet/winbox-plugin";
import { createDemoWorkbookBody } from "./demo_data.mjs";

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
  ...createDemoWorkbookBody("WinBox Plugin for o-spreadsheet"),
};

class WinBoxDemoApp extends Component {
  setup() {
    this.model = markRaw(
      new Model(DEMO_DATA, {
        mode: "normal",
      })
    );
    window.__WINBOX_DEMO_MODEL__ = this.model;
  }
}

WinBoxDemoApp.template = xml/* xml */ `
  <div class="w-100 h-100">
    <Spreadsheet model="this.model"/>
  </div>
`;
WinBoxDemoApp.components = { Spreadsheet };
WinBoxDemoApp.props = {};

async function bootstrap() {
  const templates = await (
    await fetch("../node_modules/@odoo/o-spreadsheet/dist/o_spreadsheet.xml")
  ).text();
  const app = new App({ dev: true, templates });
  const root = app.createRoot(WinBoxDemoApp);
  root.mount(document.getElementById("app"));
}

whenReady(bootstrap);
