export { WinBoxTopbarBadge } from "./components/topbar_badge";
export { WINBOX_FUNCTION, WINBOX_HTML_FUNCTION } from "./functions";
export { installWinBoxPlugin, uninstallWinBoxPlugin } from "./menus_and_icons";
export {
  cancelSpreadsheetPointerDrag,
  installPointerGuard,
  runAfterPointerRelease,
  uninstallPointerGuard,
} from "./pointer_guard";
export type {
  WinBoxConstructor,
  WinBoxConstructorOptions,
  WinBoxControlOptions,
  WinBoxInstance,
  WinBoxManagedWindow,
  WinBoxPluginOptions,
  WinBoxSourceCell,
  WinBoxSplitMode,
  WinBoxWindowOptions,
} from "./types";
export {
  WINBOX_SCHEME_PREFIX,
  applyOptionFlags,
  buildWinBoxUrl,
  formatWinBoxUrlRepresentation,
  isHttpUrl,
  isWinBoxUrl,
  parseWinBoxUrl,
  sanitizeLinkLabel,
  withHttps,
} from "./url_scheme";
export { resolveWinBoxConstructor, setWinBoxConstructor } from "./winbox_loader";
export { WinBoxStore, configureWinBoxPlugin, getWinBoxPluginConfig } from "./winbox_store";
export { WinBoxUIPlugin } from "./winbox_ui_plugin";
