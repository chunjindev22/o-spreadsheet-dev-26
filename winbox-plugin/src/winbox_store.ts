import { proxy } from "@odoo/owl";
import { Command, stores } from "@odoo/o-spreadsheet";
import {
  WinBoxConstructorOptions,
  WinBoxInstance,
  WinBoxManagedWindow,
  WinBoxPluginOptions,
  WinBoxSourceCell,
  WinBoxSplitMode,
  WinBoxWindowOptions,
} from "./types";
import { isHttpUrl, isWinBoxUrl, parseWinBoxUrl, withHttps } from "./url_scheme";
import { cancelSpreadsheetPointerDrag } from "./pointer_guard";
import { resolveWinBoxConstructor } from "./winbox_loader";

interface WorkspaceBounds {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveDimension(
  value: number | string | undefined,
  total: number,
  fallback: number
): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(160, Math.min(value, total));
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.endsWith("%")) {
      const pct = parseFloat(trimmed.slice(0, -1));
      if (Number.isFinite(pct)) {
        return Math.max(160, Math.round((total * pct) / 100));
      }
    }
    const parsed = parseFloat(trimmed);
    if (Number.isFinite(parsed)) {
      return Math.max(160, Math.min(parsed, total));
    }
  }
  return Math.max(160, Math.min(fallback, total));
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
      const existing = this.state.windows.find(
        (w) => w.url === normalizedUrl && !w.isHtml && Boolean(w.modal) === Boolean(options.modal)
      );
      if (existing) {
        const instance = this.instances.get(existing.id);
        if (instance) {
          if (options.title) {
            existing.title = options.title;
            instance.setTitle(options.title);
          }
          if (options.sourceCell) {
            existing.sourceCell = options.sourceCell;
          }
          if (options.split) {
            const bounds = this.getWorkspaceBounds();
            const rect = this.computeSplitRect(options.split, bounds);
            instance.resize(rect.width, rect.height).move(rect.x, rect.y);
          } else if (options.width !== undefined || options.height !== undefined) {
            const bounds = this.getWorkspaceBounds();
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
          return;
        }
      }
    }

    const WinBox = resolveWinBoxConstructor();
    const bounds = this.getWorkspaceBounds();
    const id = options.id || `wb-sheet-${++this.idCounter}`;
    const title =
      options.title ||
      normalizedUrl ||
      (options.html ? "HTML View" : "WinBox Window");

    const defaultW = resolveDimension(runtimeConfig.defaultWidth, bounds.width, 820);
    const defaultH = resolveDimension(runtimeConfig.defaultHeight, bounds.height, 540);
    let width = resolveDimension(options.width, bounds.width, defaultW);
    let height = resolveDimension(options.height, bounds.height, defaultH);

    let x: number;
    let y: number;

    if (options.split) {
      const splitRect = this.computeSplitRect(options.split, bounds);
      x = splitRect.x;
      y = splitRect.y;
      width = splitRect.width;
      height = splitRect.height;
    } else if (options.modal) {
      x = Math.max(bounds.left, bounds.left + Math.round((bounds.width - width) / 2));
      y = Math.max(bounds.top, bounds.top + Math.round((bounds.height - height) / 2));
    } else {
      const step = this.cascadeStep % 6;
      this.cascadeStep++;
      const offsetX = 24 + step * 28;
      const offsetY = 20 + step * 28;
      const maxLeft = Math.max(bounds.left, bounds.left + bounds.width - width);
      const maxTop = Math.max(bounds.top, bounds.top + bounds.height - height);
      x =
        options.x !== undefined
          ? resolveDimension(options.x, bounds.width, bounds.left + offsetX)
          : Math.min(bounds.left + offsetX, maxLeft);
      y =
        options.y !== undefined
          ? resolveDimension(options.y, bounds.height, bounds.top + offsetY)
          : Math.min(bounds.top + offsetY, maxTop);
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

    const classes = [
      "wb-os-window",
      this.isDarkMode() ? "wb-os-dark" : "wb-os-light",
    ];
    if (options.className) {
      classes.push(options.className);
    }

    const constructorOptions: WinBoxConstructorOptions = {
      id,
      title,
      url: normalizedUrl,
      html: normalizedUrl ? undefined : options.html,
      width,
      height,
      x,
      y,
      top: bounds.top,
      right: bounds.right,
      bottom: bounds.bottom,
      left: bounds.left,
      min: options.min,
      max: options.max,
      modal: options.modal,
      background: options.background,
      class: classes,
      onfocus: () => {
        const target = this.state.windows.find((w) => w.id === id);
        if (target) {
          target.minimized = false;
        }
      },
      onminimize: () => {
        const target = this.state.windows.find((w) => w.id === id);
        if (target) {
          target.minimized = true;
          target.maximized = false;
        }
      },
      onmaximize: () => {
        const target = this.state.windows.find((w) => w.id === id);
        if (target) {
          target.maximized = true;
          target.minimized = false;
        }
      },
      onfullscreen: () => {
        const target = this.state.windows.find((w) => w.id === id);
        if (target) {
          target.fullscreen = true;
          target.minimized = false;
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

    // Preserve `onrestore` hook if present at runtime in WinBox
    (constructorOptions as WinBoxConstructorOptions & { onrestore?: () => void }).onrestore =
      () => {
        const target = this.state.windows.find((w) => w.id === id);
        if (target) {
          target.minimized = false;
          target.maximized = false;
          target.fullscreen = false;
        }
      };

    const instance = new WinBox(constructorOptions);
    this.instances.set(id, instance);
    this.state.windows.push(managed);

    this.attachCustomControls(instance, managed);

    if (options.fullscreen) {
      instance.fullscreen(true);
    }
  }

  openLauncherDialog(): void {
    cancelSpreadsheetPointerDrag();
    const activeCell = this.getters.getActivePosition();
    const cellLink = this.getters.getEvaluatedCell(activeCell).link;
    const initialUrl =
      cellLink && isHttpUrl(cellLink.url) ? cellLink.url : "https://nextapps-de.github.io/winbox/";

    const formId = `wb-launcher-${Date.now()}`;
    const html = `
      <form id="${formId}" class="wb-os-launcher">
        <label class="wb-os-field">
          <span>URL or HTML</span>
          <input name="target" type="text" required value="${escapeHtml(initialUrl)}" placeholder="https://example.com or <h1>Hello</h1>" />
        </label>
        <label class="wb-os-field">
          <span>Window Title</span>
          <input name="title" type="text" placeholder="Optional title" />
        </label>
        <div class="wb-os-row">
          <label class="wb-os-field">
            <span>Width</span>
            <input name="width" type="text" value="840" />
          </label>
          <label class="wb-os-field">
            <span>Height</span>
            <input name="height" type="text" value="560" />
          </label>
          <label class="wb-os-field">
            <span>Placement</span>
            <select name="split">
              <option value="">Floating</option>
              <option value="right">Split Right</option>
              <option value="left">Split Left</option>
              <option value="top">Split Top</option>
              <option value="bottom">Split Bottom</option>
            </select>
          </label>
        </div>
        <div class="wb-os-actions">
          <button type="submit" class="wb-os-btn wb-os-btn-primary">Open Window</button>
        </div>
      </form>
    `;

    const WinBox = resolveWinBoxConstructor();
    const bounds = this.getWorkspaceBounds();
    const width = Math.min(480, bounds.width);
    const height = Math.min(310, bounds.height);
    const launcher = new WinBox({
      title: "Open in WinBox",
      html,
      width,
      height,
      x: bounds.left + Math.max(0, Math.round((bounds.width - width) / 2)),
      y: bounds.top + Math.max(0, Math.round((bounds.height - height) / 2)),
      top: bounds.top,
      right: bounds.right,
      bottom: bounds.bottom,
      left: bounds.left,
      modal: true,
      class: [
        "wb-os-window",
        "wb-os-launcher-window",
        this.isDarkMode() ? "wb-os-dark" : "wb-os-light",
      ],
    });
    this.isolateHeaderControls(launcher);

    const form = launcher.body?.querySelector?.(`#${formId}`) as HTMLFormElement | null;
    if (form) {
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const data = new FormData(form);
        const rawTarget = String(data.get("target") || "").trim();
        const title = String(data.get("title") || "").trim() || undefined;
        const rawWidth = String(data.get("width") || "").trim() || undefined;
        const rawHeight = String(data.get("height") || "").trim() || undefined;
        const rawSplit = String(data.get("split") || "").trim() as WinBoxSplitMode | "";
        launcher.close();

        if (!rawTarget) {
          return;
        }
        const isHtml = rawTarget.startsWith("<");
        this.openWindow({
          url: isHtml ? undefined : withHttps(rawTarget),
          html: isHtml ? rawTarget : undefined,
          title,
          width: rawWidth,
          height: rawHeight,
          split: rawSplit || undefined,
        });
      });
    }
  }

  focusWindow(id: string): void {
    const managed = this.state.windows.find((w) => w.id === id);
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
    const bounds = this.getWorkspaceBounds();
    const cols = Math.ceil(Math.sqrt(openWindows.length));
    const rows = Math.ceil(openWindows.length / cols);
    const cellW = Math.max(160, Math.floor(bounds.width / cols));
    const cellH = Math.max(140, Math.floor(bounds.height / rows));

    openWindows.forEach((managed, idx) => {
      const instance = this.instances.get(managed.id);
      if (!instance) {
        return;
      }
      if (instance.min || instance.max) {
        instance.minimize(false);
      }
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = bounds.left + col * cellW;
      const y = bounds.top + row * cellH;
      const w = col === cols - 1 ? bounds.width - col * cellW : cellW;
      const h = row === rows - 1 ? bounds.height - row * cellH : cellH;
      instance.resize(w, h).move(x, y);
      managed.minimized = false;
      managed.maximized = false;
    });
  }

  cascadeWindows(): void {
    const openWindows = this.state.windows.filter((w) => this.instances.has(w.id));
    if (openWindows.length === 0) {
      return;
    }
    const bounds = this.getWorkspaceBounds();
    const w = resolveDimension(runtimeConfig.defaultWidth, bounds.width, 820);
    const h = resolveDimension(runtimeConfig.defaultHeight, bounds.height, 540);

    openWindows.forEach((managed, idx) => {
      const instance = this.instances.get(managed.id);
      if (!instance) {
        return;
      }
      if (instance.min || instance.max) {
        instance.minimize(false);
      }
      const step = idx % 6;
      const x = Math.min(bounds.left + 24 + step * 28, Math.max(bounds.left, bounds.left + bounds.width - w));
      const y = Math.min(bounds.top + 20 + step * 28, Math.max(bounds.top, bounds.top + bounds.height - h));
      instance.resize(w, h).move(x, y).focus();
      managed.minimized = false;
      managed.maximized = false;
    });
  }

  togglePinWindow(id: string): void {
    const managed = this.state.windows.find((w) => w.id === id);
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

  private getDomElement(instance: WinBoxInstance): HTMLElement | undefined {
    return instance.window || instance.dom;
  }

  private isolateHeaderControls(instance: WinBoxInstance): void {
    const controlBar = this.getDomElement(instance)?.querySelector?.(".wb-control") as
      | HTMLElement
      | null
      | undefined;
    if (!controlBar) {
      return;
    }
    const stopControlDrag = (ev: Event) => {
      ev.stopPropagation();
      if (ev.cancelable) {
        ev.preventDefault();
      }
    };
    controlBar.addEventListener("mousedown", stopControlDrag);
    controlBar.addEventListener("pointerdown", stopControlDrag);
    controlBar.addEventListener("touchstart", stopControlDrag, { passive: false });
  }

  private attachCustomControls(instance: WinBoxInstance, managed: WinBoxManagedWindow): void {
    this.isolateHeaderControls(instance);
    if (typeof instance.addControl !== "function") {
      return;
    }

    if (managed.sourceCell) {
      instance.addControl({
        index: 0,
        class: "wb-ctrl-locate",
        click: (event) => {
          event.stopPropagation();
          event.preventDefault();
          const cell = managed.sourceCell;
          if (!cell) {
            return;
          }
          const activeSheetId = this.getters.getActiveSheetId();
          if (cell.sheetId && cell.sheetId !== activeSheetId) {
            this.model.dispatch("ACTIVATE_SHEET", {
              sheetIdFrom: activeSheetId,
              sheetIdTo: cell.sheetId,
            });
          }
          this.model.selection.selectCell(cell.col, cell.row);
        },
      });
      this.setControlTitle(instance, "wb-ctrl-locate", "Jump to source cell");
    }

    instance.addControl({
      index: 0,
      class: "wb-ctrl-pin",
      click: (event) => {
        event.stopPropagation();
        event.preventDefault();
        this.togglePinWindow(managed.id);
      },
    });
    this.setControlTitle(instance, "wb-ctrl-pin", "Pin window on top");

    if (managed.url) {
      instance.addControl({
        index: 0,
        class: "wb-ctrl-external",
        click: (event) => {
          event.stopPropagation();
          event.preventDefault();
          if (managed.url) {
            window.open(managed.url, "_blank", "noopener,noreferrer");
          }
        },
      });
      this.setControlTitle(instance, "wb-ctrl-external", "Open in browser tab");

      instance.addControl({
        index: 0,
        class: "wb-ctrl-reload",
        click: (event) => {
          event.stopPropagation();
          event.preventDefault();
          if (managed.url) {
            instance.setUrl(managed.url);
          }
        },
      });
      this.setControlTitle(instance, "wb-ctrl-reload", "Reload");
    }
  }

  private setControlTitle(instance: WinBoxInstance, className: string, title: string): void {
    const el = this.getDomElement(instance)?.querySelector?.(`.${className}`) as
      | HTMLElement
      | null
      | undefined;
    if (el) {
      el.title = title;
    }
  }

  private isDarkMode(): boolean {
    try {
      return Boolean(this.getters.isDarkMode());
    } catch {
      return false;
    }
  }

  private computeSplitRect(
    split: WinBoxSplitMode,
    bounds: WorkspaceBounds
  ): { x: number; y: number; width: number; height: number } {
    const halfW = Math.max(200, Math.floor(bounds.width / 2));
    const halfH = Math.max(160, Math.floor(bounds.height / 2));
    switch (split) {
      case "right":
        return {
          x: bounds.left + bounds.width - halfW,
          y: bounds.top,
          width: halfW,
          height: bounds.height,
        };
      case "left":
        return {
          x: bounds.left,
          y: bounds.top,
          width: halfW,
          height: bounds.height,
        };
      case "top":
        return {
          x: bounds.left,
          y: bounds.top,
          width: bounds.width,
          height: halfH,
        };
      case "bottom":
        return {
          x: bounds.left,
          y: bounds.top + bounds.height - halfH,
          width: bounds.width,
          height: halfH,
        };
    }
  }

  private getWorkspaceBounds(): WorkspaceBounds {
    const viewportW = typeof window !== "undefined" && window.innerWidth > 0 ? window.innerWidth : 1280;
    const viewportH = typeof window !== "undefined" && window.innerHeight > 0 ? window.innerHeight : 720;

    if (!runtimeConfig.constrainToSheet || typeof document === "undefined") {
      return {
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: viewportW,
        height: viewportH,
      };
    }

    const rootEl = document.querySelector(".o-spreadsheet") as HTMLElement | null;
    if (!rootEl) {
      return {
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: viewportW,
        height: viewportH,
      };
    }

    const rootRect = rootEl.getBoundingClientRect();
    if (!rootRect.width || !rootRect.height) {
      return {
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: viewportW,
        height: viewportH,
      };
    }

    const topBarRect = rootEl.querySelector(".o-spreadsheet-topbar-wrapper")?.getBoundingClientRect();
    const bottomBarRect = rootEl.querySelector(".o-spreadsheet-bottombar-wrapper")?.getBoundingClientRect();

    const top = Math.max(0, Math.round(topBarRect ? topBarRect.bottom : rootRect.top));
    const bottomEdge = Math.min(
      viewportH,
      Math.round(bottomBarRect && bottomBarRect.height > 0 ? bottomBarRect.top : rootRect.bottom)
    );
    const left = Math.max(0, Math.round(rootRect.left));
    const rightEdge = Math.min(viewportW, Math.round(rootRect.right));

    return {
      top,
      left,
      right: Math.max(0, viewportW - rightEdge),
      bottom: Math.max(0, viewportH - bottomEdge),
      width: Math.max(320, rightEdge - left),
      height: Math.max(240, bottomEdge - top),
    };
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
