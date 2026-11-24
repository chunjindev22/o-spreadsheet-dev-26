import { CellPosition, registries, stores } from "@odoo/o-spreadsheet";
import { WinBoxTopbarBadge } from "./components/topbar_badge";
import { WINBOX_FUNCTION, WINBOX_HTML_FUNCTION } from "./functions";
import {
  installPointerGuard,
  runAfterPointerRelease,
  uninstallPointerGuard,
} from "./pointer_guard";
import { SpreadsheetChildEnv, WinBoxPluginOptions, WinBoxSplitMode } from "./types";
import {
  formatWinBoxUrlRepresentation,
  isHttpUrl,
  isWinBoxUrl,
  parseWinBoxUrl,
  withHttps,
} from "./url_scheme";
import { setWinBoxConstructor } from "./winbox_loader";
import {
  WinBoxStore,
  configureWinBoxPlugin,
  getWinBoxPluginConfig,
} from "./winbox_store";
import { WinBoxUIPlugin } from "./winbox_ui_plugin";

const REGISTRY_KEYS = {
  store: "winbox",
  uiPlugin: "winbox_ui",
  funcWinBox: "WINBOX",
  funcWinBoxHtml: "WINBOX.HTML",
  urlWinBox: "winbox_scheme",
  urlWeb: "winbox_web_url",
  cellIcon: "winbox_cell_icon",
  cellMenuOpen: "winbox_open_cell",
  cellMenuSplit: "winbox_split_right",
  cellMenuTab: "winbox_open_new_tab",
  topbarMenu: "winbox",
  topbarComponent: "winbox_topbar_badge",
} as const;

const WINBOX_CELL_SVG = {
  name: "winbox_window_icon",
  width: 18,
  height: 18,
  paths: [
    {
      path: "M3 4.5A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 3 13.5v-9Zm1.5.5v1.5h9V5h-9Zm0 3v5.5h9V8h-9Z",
      fillColor: "#1d4ed8",
    },
  ],
};

const WINBOX_CELL_HOVER_SVG = {
  name: "winbox_window_icon_hover",
  width: 18,
  height: 18,
  paths: [
    {
      path: "M3 4.5A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 3 13.5v-9Zm1.5.5v1.5h9V5h-9Zm0 3v5.5h9V8h-9Z",
      fillColor: "#1e40af",
    },
  ],
};

function getActiveCellTarget(env: SpreadsheetChildEnv): {
  position: CellPosition;
  linkUrl?: string;
  title?: string;
  rawHtml?: string;
  externalUrl?: string;
} {
  const position = env.model.getters.getActivePosition();
  const evaluated = env.model.getters.getEvaluatedCell(position);
  if (evaluated.link) {
    const url = evaluated.link.url;
    if (isWinBoxUrl(url)) {
      const parsed = parseWinBoxUrl(url);
      return {
        position,
        linkUrl: url,
        title: parsed.title || evaluated.link.label,
        externalUrl: parsed.url,
      };
    }
    if (isHttpUrl(url)) {
      return {
        position,
        linkUrl: url,
        title: evaluated.link.label || url,
        externalUrl: url,
      };
    }
  }

  const rawText = typeof evaluated.value === "string" ? evaluated.value.trim() : "";
  if (isHttpUrl(rawText) || isWinBoxUrl(rawText)) {
    return {
      position,
      linkUrl: rawText,
      externalUrl: isHttpUrl(rawText) ? rawText : parseWinBoxUrl(rawText).url,
    };
  }
  if (rawText.startsWith("<") && rawText.endsWith(">")) {
    return {
      position,
      rawHtml: rawText,
      title: "Cell HTML",
    };
  }

  return { position };
}

function openCellInWinBox(
  env: SpreadsheetChildEnv,
  position: CellPosition,
  split?: WinBoxSplitMode
): void {
  const winBoxStore = env.getStore(WinBoxStore);
  const evaluated = env.model.getters.getEvaluatedCell(position);
  if (evaluated.link) {
    winBoxStore.openFromUrl(
      evaluated.link.url,
      {
        title: isWinBoxUrl(evaluated.link.url)
          ? parseWinBoxUrl(evaluated.link.url).title || evaluated.link.label
          : evaluated.link.label,
        ...(split ? { split } : {}),
      },
      position
    );
    return;
  }

  const rawText = typeof evaluated.value === "string" ? evaluated.value.trim() : "";
  if (isHttpUrl(rawText) || isWinBoxUrl(rawText)) {
    winBoxStore.openFromUrl(rawText, split ? { split } : {}, position);
  } else if (rawText.startsWith("<")) {
    winBoxStore.openWindow({
      html: rawText,
      title: "Cell HTML",
      ...(split ? { split } : {}),
      sourceCell: position,
    });
  }
}

export function installWinBoxPlugin(options: WinBoxPluginOptions = {}): void {
  setWinBoxConstructor(options.winboxConstructor);
  configureWinBoxPlugin(options);
  installPointerGuard();

  registries.featurePluginRegistry.replace(REGISTRY_KEYS.uiPlugin, WinBoxUIPlugin);
  stores.globalStores.replace(REGISTRY_KEYS.store, WinBoxStore);

  registries.functionRegistry.replace(REGISTRY_KEYS.funcWinBox, WINBOX_FUNCTION);
  registries.functionRegistry.replace(REGISTRY_KEYS.funcWinBoxHtml, WINBOX_HTML_FUNCTION);

  registries.urlRegistry.replace(REGISTRY_KEYS.urlWinBox, {
    sequence: -10,
    title: "WinBox",
    match: (url) => isWinBoxUrl(url),
    createLink: (url, label) => ({
      url,
      label: label || formatWinBoxUrlRepresentation(url),
      isExternal: false,
      isUrlEditable: true,
    }),
    urlRepresentation: (url) => formatWinBoxUrlRepresentation(url),
    open: (url, env) => {
      const store = env.getStore(WinBoxStore);
      const parsed = parseWinBoxUrl(url);
      const activePos = env.model.getters.getActivePosition();
      const activeLink = env.model.getters.getEvaluatedCell(activePos).link;
      const sourceCell = activeLink?.url === url ? activePos : undefined;
      store.openFromUrl(url, { title: parsed.title || activeLink?.label }, sourceCell);
    },
  });

  registries.urlRegistry.replace(REGISTRY_KEYS.urlWeb, {
    sequence: 10,
    title: "Web (WinBox)",
    match: (url) => isHttpUrl(url),
    createLink: (url, label) => {
      const normalized = withHttps(url);
      return {
        url: normalized,
        label: label || normalized,
        isExternal: true,
        isUrlEditable: true,
      };
    },
    urlRepresentation: (url) => url,
    open: (url, env, isMiddleClick) => {
      const store = env.getStore(WinBoxStore);
      if (isMiddleClick || !store.interceptWebLinks) {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
      const activePos = env.model.getters.getActivePosition();
      const activeLink = env.model.getters.getEvaluatedCell(activePos).link;
      const sourceCell = activeLink?.url === url ? activePos : undefined;
      store.openFromUrl(url, { title: activeLink?.label || url }, sourceCell);
    },
  });

  registries.iconsOnCellRegistry.replace(REGISTRY_KEYS.cellIcon, (getters, position) => {
    const mode = getWinBoxPluginConfig().showCellIcon;
    if (mode === "none") {
      return undefined;
    }
    const cell = getters.getEvaluatedCell(position);
    if (!cell?.link) {
      return undefined;
    }
    const isWinBox = isWinBoxUrl(cell.link.url);
    if (mode === "winbox" && !isWinBox) {
      return undefined;
    }
    if (!isWinBox && !isHttpUrl(cell.link.url)) {
      return undefined;
    }

    return {
      type: "winbox_cell_icon",
      position,
      horizontalAlign: "right",
      size: 16,
      margin: 4,
      priority: 6,
      svg: WINBOX_CELL_SVG,
      hoverSvg: WINBOX_CELL_HOVER_SVG,
      onClick: (pos, env) => {
        runAfterPointerRelease(() => openCellInWinBox(env, pos));
      },
    };
  });

  registries.cellMenuRegistry.replace(REGISTRY_KEYS.cellMenuOpen, {
    name: "Open in WinBox",
    sequence: 151,
    isReadonlyAllowed: true,
    isEnabledOnLockedSheet: true,
    isVisible: (env) => {
      const target = getActiveCellTarget(env);
      return Boolean(target.linkUrl || target.rawHtml);
    },
    execute: (env) => {
      const target = getActiveCellTarget(env);
      openCellInWinBox(env, target.position);
    },
  });

  registries.cellMenuRegistry.replace(REGISTRY_KEYS.cellMenuSplit, {
    name: "Open in WinBox (Split Right)",
    sequence: 152,
    isReadonlyAllowed: true,
    isEnabledOnLockedSheet: true,
    isVisible: (env) => {
      const target = getActiveCellTarget(env);
      return Boolean(target.linkUrl || target.rawHtml);
    },
    execute: (env) => {
      const target = getActiveCellTarget(env);
      openCellInWinBox(env, target.position, "right");
    },
  });

  registries.cellMenuRegistry.replace(REGISTRY_KEYS.cellMenuTab, {
    name: "Open Link in New Tab",
    sequence: 153,
    isReadonlyAllowed: true,
    isEnabledOnLockedSheet: true,
    isVisible: (env) => Boolean(getActiveCellTarget(env).externalUrl),
    execute: (env) => {
      const target = getActiveCellTarget(env);
      if (target.externalUrl) {
        window.open(target.externalUrl, "_blank", "noopener,noreferrer");
      }
    },
  });

  registries.topbarMenuRegistry.replace(REGISTRY_KEYS.topbarMenu, {
    name: "Windows",
    sequence: 65,
    isReadonlyAllowed: true,
    isEnabledOnLockedSheet: true,
    children: [
      {
        id: "winbox_launcher",
        name: "Open URL / HTML in WinBox…",
        sequence: 10,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        execute: (env) => env.getStore(WinBoxStore).openLauncherDialog(),
      },
      {
        id: "winbox_toggle_intercept",
        name: "Open Cell Web Links in WinBox",
        sequence: 20,
        separator: true,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isActive: (env) => env.getStore(WinBoxStore).interceptWebLinks,
        execute: (env) => env.getStore(WinBoxStore).toggleInterceptWebLinks(),
      },
      {
        id: "winbox_tile",
        name: "Tile Windows",
        sequence: 30,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).tileWindows(),
      },
      {
        id: "winbox_cascade",
        name: "Cascade Windows",
        sequence: 40,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).cascadeWindows(),
      },
      {
        id: "winbox_minimize_all",
        name: "Minimize All",
        sequence: 50,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).minimizeAll(),
      },
      {
        id: "winbox_restore_all",
        name: "Restore All",
        sequence: 60,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).restoreAll(),
      },
      {
        id: "winbox_close_all",
        name: "Close All Windows",
        sequence: 70,
        separator: true,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).closeAll(),
      },
      (env) => {
        const store = env.getStore(WinBoxStore);
        return store.windows.map((win, idx) => ({
          id: `winbox_active_${win.id}`,
          name: `${win.minimized ? "▭ " : "▣ "}${win.title}`,
          sequence: 100 + idx,
          isReadonlyAllowed: true,
          isEnabledOnLockedSheet: true,
          execute: (childEnv: SpreadsheetChildEnv) => {
            childEnv.getStore(WinBoxStore).focusWindow(win.id);
          },
        }));
      },
    ],
  });

  registries.topbarComponentRegistry.replace(REGISTRY_KEYS.topbarComponent, {
    component: WinBoxTopbarBadge,
    isVisible: (env) => env.getStore(WinBoxStore).windows.length > 0,
    sequence: 5,
  });
}

export function uninstallWinBoxPlugin(): void {
  uninstallPointerGuard();
  setWinBoxConstructor(undefined);
  registries.featurePluginRegistry.remove(REGISTRY_KEYS.uiPlugin);
  stores.globalStores.remove(REGISTRY_KEYS.store);
  registries.functionRegistry.remove(REGISTRY_KEYS.funcWinBox);
  registries.functionRegistry.remove(REGISTRY_KEYS.funcWinBoxHtml);
  registries.urlRegistry.remove(REGISTRY_KEYS.urlWinBox);
  registries.urlRegistry.remove(REGISTRY_KEYS.urlWeb);
  registries.iconsOnCellRegistry.remove(REGISTRY_KEYS.cellIcon);
  registries.cellMenuRegistry.remove(REGISTRY_KEYS.cellMenuOpen);
  registries.cellMenuRegistry.remove(REGISTRY_KEYS.cellMenuSplit);
  registries.cellMenuRegistry.remove(REGISTRY_KEYS.cellMenuTab);
  registries.topbarMenuRegistry.remove(REGISTRY_KEYS.topbarMenu);
  registries.topbarComponentRegistry.remove(REGISTRY_KEYS.topbarComponent);
}
