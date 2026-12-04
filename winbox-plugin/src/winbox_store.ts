import { proxy } from "@odoo/owl";
import { Command, stores } from "@odoo/o-spreadsheet";
import { cancelSpreadsheetPointerDrag } from "./pointer_guard";
import {
  WinBoxConstructorOptions,
  WinBoxInstance,
  WinBoxManagedWindow,
  WinBoxPluginOptions,
  WinBoxSourceCell,
  WinBoxWindowOptions,
} from "./types";
import { isHttpUrl, isWinBoxUrl, parseWinBoxUrl, withHttps } from "./url_scheme";
import { attachWinBoxControls, openWinBoxLauncherDialog } from "./winbox_dom";
import {
  computeCascadeRects,
  computeInitialWindowRect,
  computeSplitRect,
  computeTileRects,
  getWorkspaceBounds,
  resolveDimension,
} from "./winbox_layout";
import { resolveWinBoxConstructor } from "./winbox_loader";

interface WinBoxStoreState {
  windows: WinBoxManagedWindow[];
  interceptWebLinks: boolean;
  reuseWindowByUrl: boolean;
  showCellIcon: "winbox" | "all" | "none";
}

interface RuntimeConfig {
  interceptWebLinks: boolean;
  reuseWindowByUrl: boolean;
  showCellIcon: "winbox" | "all" | "none";
  defaultWidth: number | string;
  defaultHeight: number | string;
  constrainToSheet: boolean;
}

const DEFAULT_RUNTIME_CONFIG: RuntimeConfig = {
  interceptWebLinks: true,
  reuseWindowByUrl: true,
  showCellIcon: "all",
  defaultWidth: 820,
  defaultHeight: 540,
  constrainToSheet: true,
};

let runtimeConfig: RuntimeConfig = { ...DEFAULT_RUNTIME_CONFIG };

export function configureWinBoxPlugin(options: WinBoxPluginOptions = {}): void {
  runtimeConfig = {
    interceptWebLinks: options.interceptWebLinks ?? DEFAULT_RUNTIME_CONFIG.interceptWebLinks,
    reuseWindowByUrl: options.reuseWindowByUrl ?? DEFAULT_RUNTIME_CONFIG.reuseWindowByUrl,
    showCellIcon: options.showCellIcon ?? DEFAULT_RUNTIME_CONFIG.showCellIcon,
    defaultWidth: options.defaultWidth ?? DEFAULT_RUNTIME_CONFIG.defaultWidth,
    defaultHeight: options.defaultHeight ?? DEFAULT_RUNTIME_CONFIG.defaultHeight,
    constrainToSheet: options.constrainToSheet ?? DEFAULT_RUNTIME_CONFIG.constrainToSheet,
  };
}

export function getWinBoxPluginConfig(): Readonly<RuntimeConfig> {
  return runtimeConfig;
}

export class WinBoxStore extends stores.SpreadsheetStore {
  mutators = [
    "openWindow",
    "openFromUrl",
    "openLauncherDialog",
    "focusWindow",
    "closeWindow",
    "closeAll",
    "minimizeAll",
    "restoreAll",
    "tileWindows",
    "cascadeWindows",
    "togglePinWindow",
    "setInterceptWebLinks",
    "toggleInterceptWebLinks",
    "syncTheme",
  ] as const;

  private state = proxy<WinBoxStoreState>({
    windows: [],
    interceptWebLinks: runtimeConfig.interceptWebLinks,
    reuseWindowByUrl: runtimeConfig.reuseWindowByUrl,
    showCellIcon: runtimeConfig.showCellIcon,
  });

  private instances = new Map<string, WinBoxInstance>();
  private idCounter = 0;
  private cascadeStep = 0;
  private disposing = false;

  constructor(get: ConstructorParameters<typeof stores.SpreadsheetStore>[0]) {
    super(get);
    this.onDispose(() => {
      this.disposeAllWindows();
    });
  }

  get windows(): WinBoxManagedWindow[] {
    return this.state.windows;
  }

  get activeWindowCount(): number {
    return this.state.windows.length;
  }

  get interceptWebLinks(): boolean {
    return this.state.interceptWebLinks;
  }

  get reuseWindowByUrl(): boolean {
    return this.state.reuseWindowByUrl;
  }

  get showCellIcon(): "winbox" | "all" | "none" {
    return this.state.showCellIcon;
  }

  hasWindowForCell(sheetId: string, col: number, row: number): boolean {
    return this.state.windows.some(
      (w) =>
        w.sourceCell?.sheetId === sheetId &&
        w.sourceCell?.col === col &&
        w.sourceCell?.row === row
    );
  }

  protected handle(cmd: Command): void {
    if (cmd.type === "UPDATE_COLOR_SCHEME") {
      this.syncTheme();
    }
  }

  setInterceptWebLinks(enabled: boolean): void {
    this.state.interceptWebLinks = enabled;
  }

  toggleInterceptWebLinks(): void {
    this.state.interceptWebLinks = !this.state.interceptWebLinks;
  }

  syncTheme(): void {
    const isDark = this.isDarkMode();
    for (const instance of this.instances.values()) {
      if (isDark) {
        instance.addClass("wb-os-dark");
        instance.removeClass("wb-os-light");
      } else {
        instance.addClass("wb-os-light");
        instance.removeClass("wb-os-dark");
      }
    }
  }

  openFromUrl(
    rawUrl: string,
    overrides: Partial<WinBoxWindowOptions> = {},
    sourceCell?: WinBoxSourceCell
  ): void {
    const parsed = isWinBoxUrl(rawUrl)
      ? parseWinBoxUrl(rawUrl)
      : {
          url: isHttpUrl(rawUrl) ? rawUrl : withHttps(rawUrl),
        };

    this.openWindow({
      ...parsed,
      ...overrides,
      sourceCell: overrides.sourceCell ?? sourceCell,
    });
  }

  openWindow(options: WinBoxWindowOptions): void {
    cancelSpreadsheetPointerDrag();
    const normalizedUrl = options.url ? withHttps(options.url) : undefined;
    const shouldReuse = options.reuse ?? this.state.reuseWindowByUrl;

    if (shouldReuse && normalizedUrl && !options.html) {
      if (this.tryReuseExistingWindow(normalizedUrl, options)) {
        return;
      }
    }

    const WinBox = resolveWinBoxConstructor();
    const bounds = getWorkspaceBounds(runtimeConfig.constrainToSheet);
    const id = options.id || `wb-sheet-${++this.idCounter}`;
    const title =
      options.title || normalizedUrl || (options.html ? "HTML View" : "WinBox Window");

    const { rect, usedCascade } = computeInitialWindowRect(
      options,
      bounds,
      runtimeConfig.defaultWidth,
      runtimeConfig.defaultHeight,
      this.cascadeStep
    );
    if (usedCascade) {
      this.cascadeStep++;
    }

    const managed: WinBoxManagedWindow = {
      id,
      title,
      url: normalizedUrl,
      isHtml: Boolean(options.html && !normalizedUrl),
      modal: Boolean(options.modal),
      minimized: Boolean(options.min),
      maximized: Boolean(options.max),
      fullscreen: Boolean(options.fullscreen),
      pinned: false,
      sourceCell: options.sourceCell,
      createdAt: Date.now(),
    };

    const classes = ["wb-os-window", this.isDarkMode() ? "wb-os-dark" : "wb-os-light"];
    if (options.className) {
      classes.push(options.className);
    }

    const constructorOptions: WinBoxConstructorOptions = {
      id,
      title,
      url: normalizedUrl,
      html: normalizedUrl ? undefined : options.html,
      width: rect.width,
      height: rect.height,
      x: rect.x,
      y: rect.y,
      top: bounds.top,
      right: bounds.right,
      bottom: bounds.bottom,
      left: bounds.left,
      min: options.min,
      max: options.max,
      modal: options.modal,
      background: options.background,
      class: classes,
      ...this.createLifecycleHooks(id),
    };

    const instance = new WinBox(constructorOptions);
    this.instances.set(id, instance);
    this.state.windows.push(managed);

    attachWinBoxControls(instance, managed, {
      onLocateCell: (cell) => this.locateSourceCell(cell),
      onTogglePin: (windowId) => this.togglePinWindow(windowId),
    });

    if (options.fullscreen) {
      instance.fullscreen(true);
    }
  }

  openLauncherDialog(): void {
    cancelSpreadsheetPointerDrag();
    const activeCell = this.getters.getActivePosition();
    const cellLink = this.getters.getEvaluatedCell(activeCell).link;
    const initialUrl =
      cellLink && isHttpUrl(cellLink.url)
        ? cellLink.url
        : "https://nextapps-de.github.io/winbox/";

    openWinBoxLauncherDialog({
      WinBox: resolveWinBoxConstructor(),
      bounds: getWorkspaceBounds(runtimeConfig.constrainToSheet),
      initialUrl,
      isDarkMode: this.isDarkMode(),
      onSubmit: (windowOptions) => this.openWindow(windowOptions),
    });
  }

  focusWindow(id: string): void {
    const managed = this.findManagedWindow(id);
    const instance = this.instances.get(id);
    if (!managed || !instance) {
      return;
    }
    this.restoreAndFocusInstance(managed, instance);
  }

  closeWindow(id: string): void {
    const instance = this.instances.get(id);
    if (instance) {
      instance.close(true);
    } else {
      const idx = this.state.windows.findIndex((w) => w.id === id);
      if (idx !== -1) {
        this.state.windows.splice(idx, 1);
      }
    }
  }

  closeAll(): void {
    const ids = [...this.instances.keys()];
    for (const id of ids) {
      this.instances.get(id)?.close(true);
    }
    this.state.windows.splice(0, this.state.windows.length);
  }

  minimizeAll(): void {
    for (const managed of this.state.windows) {
      const instance = this.instances.get(managed.id);
      if (instance && !instance.min) {
        instance.minimize(true);
      }
      managed.minimized = true;
      managed.maximized = false;
    }
  }

  restoreAll(): void {
    for (const managed of this.state.windows) {
      const instance = this.instances.get(managed.id);
      if (instance) {
        if (instance.min || instance.max) {
          instance.minimize(false);
        }
        instance.focus();
      }
      managed.minimized = false;
      managed.maximized = false;
    }
  }

  tileWindows(): void {
    const openWindows = this.state.windows.filter((w) => this.instances.has(w.id));
    if (openWindows.length === 0) {
      return;
    }
    const bounds = getWorkspaceBounds(runtimeConfig.constrainToSheet);
    const rects = computeTileRects(openWindows.length, bounds);

    openWindows.forEach((managed, idx) => {
      const instance = this.instances.get(managed.id);
      const rect = rects[idx];
      if (!instance || !rect) {
        return;
      }
      if (instance.min || instance.max) {
        instance.minimize(false);
      }
      instance.resize(rect.width, rect.height).move(rect.x, rect.y);
      managed.minimized = false;
      managed.maximized = false;
    });
  }

  cascadeWindows(): void {
    const openWindows = this.state.windows.filter((w) => this.instances.has(w.id));
    if (openWindows.length === 0) {
      return;
    }
    const bounds = getWorkspaceBounds(runtimeConfig.constrainToSheet);
    const rects = computeCascadeRects(
      openWindows.length,
      bounds,
      runtimeConfig.defaultWidth,
      runtimeConfig.defaultHeight
    );

    openWindows.forEach((managed, idx) => {
      const instance = this.instances.get(managed.id);
      const rect = rects[idx];
      if (!instance || !rect) {
        return;
      }
      if (instance.min || instance.max) {
        instance.minimize(false);
      }
      instance.resize(rect.width, rect.height).move(rect.x, rect.y).focus();
      managed.minimized = false;
      managed.maximized = false;
    });
  }

  togglePinWindow(id: string): void {
    const managed = this.findManagedWindow(id);
    const instance = this.instances.get(id);
    if (!managed || !instance) {
      return;
    }
    managed.pinned = !managed.pinned;
    if (managed.pinned) {
      instance.addClass("wb-os-pinned");
    } else {
      instance.removeClass("wb-os-pinned");
    }
  }

  private findManagedWindow(id: string): WinBoxManagedWindow | undefined {
    return this.state.windows.find((w) => w.id === id);
  }

  private tryReuseExistingWindow(normalizedUrl: string, options: WinBoxWindowOptions): boolean {
    const existing = this.state.windows.find(
      (w) => w.url === normalizedUrl && !w.isHtml && Boolean(w.modal) === Boolean(options.modal)
    );
    if (!existing) {
      return false;
    }
    const instance = this.instances.get(existing.id);
    if (!instance) {
      return false;
    }

    if (options.title) {
      existing.title = options.title;
      instance.setTitle(options.title);
    }
    if (options.sourceCell) {
      existing.sourceCell = options.sourceCell;
    }
    if (options.split) {
      const bounds = getWorkspaceBounds(runtimeConfig.constrainToSheet);
      const rect = computeSplitRect(options.split, bounds);
      instance.resize(rect.width, rect.height).move(rect.x, rect.y);
    } else if (options.width !== undefined || options.height !== undefined) {
      const bounds = getWorkspaceBounds(runtimeConfig.constrainToSheet);
      const newW =
        options.width !== undefined
          ? resolveDimension(options.width, bounds.width, instance.width)
          : instance.width;
      const newH =
        options.height !== undefined
          ? resolveDimension(options.height, bounds.height, instance.height)
          : instance.height;
      instance.resize(newW, newH);
    }
    this.restoreAndFocusInstance(existing, instance);
    return true;
  }

  private createLifecycleHooks(
    id: string
  ): Pick<
    WinBoxConstructorOptions,
    "onfocus" | "onminimize" | "onmaximize" | "onfullscreen" | "onrestore" | "onclose"
  > {
    return {
      onfocus: () => {
        const target = this.findManagedWindow(id);
        if (target) {
          target.minimized = false;
        }
      },
      onminimize: () => {
        const target = this.findManagedWindow(id);
        if (target) {
          target.minimized = true;
          target.maximized = false;
        }
      },
      onmaximize: () => {
        const target = this.findManagedWindow(id);
        if (target) {
          target.maximized = true;
          target.minimized = false;
        }
      },
      onfullscreen: () => {
        const target = this.findManagedWindow(id);
        if (target) {
          target.fullscreen = true;
          target.minimized = false;
        }
      },
      onrestore: () => {
        const target = this.findManagedWindow(id);
        if (target) {
          target.minimized = false;
          target.maximized = false;
          target.fullscreen = false;
        }
      },
      onclose: () => {
        this.instances.delete(id);
        if (!this.disposing) {
          const index = this.state.windows.findIndex((w) => w.id === id);
          if (index !== -1) {
            this.state.windows.splice(index, 1);
          }
        }
        return false;
      },
    };
  }

  private locateSourceCell(cell: WinBoxSourceCell): void {
    const activeSheetId = this.getters.getActiveSheetId();
    if (cell.sheetId && cell.sheetId !== activeSheetId) {
      this.model.dispatch("ACTIVATE_SHEET", {
        sheetIdFrom: activeSheetId,
        sheetIdTo: cell.sheetId,
      });
    }
    this.model.selection.selectCell(cell.col, cell.row);
  }

  private restoreAndFocusInstance(
    managed: WinBoxManagedWindow,
    instance: WinBoxInstance
  ): void {
    if (instance.min || instance.max) {
      instance.minimize(false);
    }
    instance.show();
    instance.focus();
    managed.minimized = false;
  }

  private isDarkMode(): boolean {
    try {
      return Boolean(this.getters.isDarkMode());
    } catch {
      return false;
    }
  }

  private disposeAllWindows(): void {
    this.disposing = true;
    try {
      for (const instance of this.instances.values()) {
        try {
          instance.close(true);
        } catch {
          // Ignore teardown errors if DOM node was already removed
        }
      }
      this.instances.clear();
      this.state.windows.splice(0, this.state.windows.length);
    } finally {
      this.disposing = false;
    }
  }
}
