// src/components/topbar_badge.ts
import { xml } from "@odoo/owl";
import { compatibility, stores as stores2 } from "@odoo/o-spreadsheet";

// src/winbox_store.ts
import { proxy } from "@odoo/owl";
import { stores } from "@odoo/o-spreadsheet";

// src/url_scheme.ts
var WINBOX_SCHEME_PREFIX = "winbox://open";
function encodeParamValue(value) {
  return encodeURIComponent(value).replace(/\(/g, "%28").replace(/\)/g, "%29");
}
function sanitizeLinkLabel(label) {
  return label.replace(/[\r\n]+/g, " ").replace(/\[/g, "(").replace(/\]/g, ")").trim();
}
function withHttps(url) {
  const trimmed = url.trim();
  if (!trimmed) {
    return trimmed;
  }
  return !/^https?:\/\//i.test(trimmed) ? `https://${trimmed}` : trimmed;
}
function isWinBoxUrl(url) {
  return typeof url === "string" && url.startsWith("winbox://");
}
function isHttpUrl(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url.trim());
}
function buildWinBoxUrl(payload) {
  const pairs = [];
  if (payload.url !== void 0 && payload.url !== "") {
    pairs.push(`url=${encodeParamValue(payload.url)}`);
  }
  if (payload.html !== void 0 && payload.html !== "") {
    pairs.push(`html=${encodeParamValue(payload.html)}`);
  }
  if (payload.title !== void 0 && payload.title !== "") {
    pairs.push(`title=${encodeParamValue(payload.title)}`);
  }
  if (payload.width !== void 0 && payload.width !== "") {
    pairs.push(`w=${encodeParamValue(String(payload.width))}`);
  }
  if (payload.height !== void 0 && payload.height !== "") {
    pairs.push(`h=${encodeParamValue(String(payload.height))}`);
  }
  if (payload.options !== void 0 && payload.options !== "") {
    pairs.push(`opts=${encodeParamValue(payload.options)}`);
  }
  return pairs.length > 0 ? `${WINBOX_SCHEME_PREFIX}?${pairs.join("&")}` : WINBOX_SCHEME_PREFIX;
}
function parseDimension(raw) {
  if (!raw) {
    return void 0;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return void 0;
  }
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }
  return trimmed;
}
var VALID_SPLITS = /* @__PURE__ */ new Set([
  "right",
  "left",
  "top",
  "bottom"
]);
function applyOptionFlags(target, rawOptions) {
  if (!rawOptions) {
    return;
  }
  const tokens = rawOptions.split(/[\s,;]+/).map((t) => t.trim()).filter(Boolean);
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === "modal") {
      target.modal = true;
    } else if (lower === "max" || lower === "maximized") {
      target.max = true;
    } else if (lower === "min" || lower === "minimized") {
      target.min = true;
    } else if (lower === "fullscreen") {
      target.fullscreen = true;
    } else if (lower === "new" || lower === "no-reuse") {
      target.reuse = false;
    } else if (lower === "reuse") {
      target.reuse = true;
    } else if (lower.startsWith("split-")) {
      const side = lower.slice("split-".length);
      if (VALID_SPLITS.has(side)) {
        target.split = side;
      }
    } else if (lower.startsWith("bg=")) {
      const bg = token.slice(3).trim();
      if (bg) {
        target.background = bg;
      }
    }
  }
}
function parseWinBoxUrl(rawUrl) {
  const result = {};
  if (!isWinBoxUrl(rawUrl)) {
    return result;
  }
  const queryStart = rawUrl.indexOf("?");
  if (queryStart === -1) {
    return result;
  }
  const query = rawUrl.slice(queryStart + 1);
  const params = new URLSearchParams(query);
  const url = params.get("url");
  if (url) {
    result.url = url;
  }
  const html = params.get("html");
  if (html) {
    result.html = html;
  }
  const title = params.get("title");
  if (title) {
    result.title = title;
  }
  const width = parseDimension(params.get("w"));
  if (width !== void 0) {
    result.width = width;
  }
  const height = parseDimension(params.get("h"));
  if (height !== void 0) {
    result.height = height;
  }
  const opts = params.get("opts");
  if (opts) {
    applyOptionFlags(result, opts);
  }
  return result;
}
function formatWinBoxUrlRepresentation(rawUrl) {
  const parsed = parseWinBoxUrl(rawUrl);
  const sizeSuffix = parsed.width !== void 0 && parsed.height !== void 0 ? ` (${parsed.width}\xD7${parsed.height})` : "";
  if (parsed.url) {
    return `\u{1FA9F} ${parsed.url}${sizeSuffix}`;
  }
  if (parsed.html) {
    const label = parsed.title || "HTML App";
    return `\u{1FA9F} ${label}${sizeSuffix}`;
  }
  return `\u{1FA9F} ${parsed.title || "WinBox Window"}${sizeSuffix}`;
}

// src/pointer_guard.ts
var SHEET_POINTER_ACTIVE_CLASS = "wb-sheet-pointer-active";
var DRAG_CANCEL_THRESHOLD_PX = 12;
var syntheticEvents = /* @__PURE__ */ new WeakSet();
var installed = false;
var isPointerDown = false;
var downX = 0;
var downY = 0;
var pendingReleaseCleanup;
function getPointerCoords(ev) {
  const mouse = ev;
  return {
    clientX: typeof mouse.clientX === "number" ? mouse.clientX : 0,
    clientY: typeof mouse.clientY === "number" ? mouse.clientY : 0
  };
}
function setSheetPointerActive(active) {
  if (typeof document === "undefined" || !document.body) {
    return;
  }
  if (active) {
    document.body.classList.add(SHEET_POINTER_ACTIVE_CLASS);
  } else {
    document.body.classList.remove(SHEET_POINTER_ACTIVE_CLASS);
  }
}
function onWindowPointerDown(ev) {
  if (syntheticEvents.has(ev)) {
    return;
  }
  const mouse = ev;
  if (typeof mouse.button === "number" && mouse.button > 0) {
    return;
  }
  isPointerDown = true;
  const coords = getPointerCoords(ev);
  downX = coords.clientX;
  downY = coords.clientY;
  const target = ev.target;
  const insideWinBox = Boolean(target?.closest?.(".winbox"));
  if (!insideWinBox) {
    setSheetPointerActive(true);
  }
}
function onWindowPointerEnd(ev) {
  if (syntheticEvents.has(ev)) {
    return;
  }
  isPointerDown = false;
  setSheetPointerActive(false);
}
function onWindowBlur() {
  isPointerDown = false;
  setSheetPointerActive(false);
  if (pendingReleaseCleanup) {
    pendingReleaseCleanup();
    pendingReleaseCleanup = void 0;
  }
}
function installPointerGuard() {
  if (installed || typeof window === "undefined") {
    return;
  }
  installed = true;
  window.addEventListener("pointerdown", onWindowPointerDown, { capture: true });
  window.addEventListener("pointerup", onWindowPointerEnd, { capture: true });
  window.addEventListener("pointercancel", onWindowPointerEnd, { capture: true });
  window.addEventListener("blur", onWindowBlur);
}
function uninstallPointerGuard() {
  if (!installed || typeof window === "undefined") {
    return;
  }
  installed = false;
  isPointerDown = false;
  setSheetPointerActive(false);
  if (pendingReleaseCleanup) {
    pendingReleaseCleanup();
    pendingReleaseCleanup = void 0;
  }
  window.removeEventListener("pointerdown", onWindowPointerDown, { capture: true });
  window.removeEventListener("pointerup", onWindowPointerEnd, { capture: true });
  window.removeEventListener("pointercancel", onWindowPointerEnd, { capture: true });
  window.removeEventListener("blur", onWindowBlur);
}
function cancelSpreadsheetPointerDrag() {
  if (typeof window === "undefined") {
    return;
  }
  const EventCtor = typeof PointerEvent !== "undefined" ? PointerEvent : typeof MouseEvent !== "undefined" ? MouseEvent : void 0;
  if (!EventCtor) {
    return;
  }
  const syntheticUp = new EventCtor("pointerup", {
    bubbles: true,
    cancelable: true
  });
  syntheticEvents.add(syntheticUp);
  window.dispatchEvent(syntheticUp);
}
function runAfterPointerRelease(fn) {
  cancelSpreadsheetPointerDrag();
  if (pendingReleaseCleanup) {
    pendingReleaseCleanup();
    pendingReleaseCleanup = void 0;
  }
  if (!isPointerDown || typeof window === "undefined") {
    fn();
    return;
  }
  const cleanup = () => {
    window.removeEventListener("pointerup", handleRelease, { capture: true });
    window.removeEventListener("pointercancel", handleCancel, { capture: true });
    pendingReleaseCleanup = void 0;
  };
  const handleRelease = (ev) => {
    if (syntheticEvents.has(ev)) {
      return;
    }
    cleanup();
    const { clientX, clientY } = getPointerCoords(ev);
    const distance = Math.hypot(clientX - downX, clientY - downY);
    if (distance <= DRAG_CANCEL_THRESHOLD_PX) {
      fn();
    }
  };
  const handleCancel = (ev) => {
    if (syntheticEvents.has(ev)) {
      return;
    }
    cleanup();
  };
  pendingReleaseCleanup = cleanup;
  window.addEventListener("pointerup", handleRelease, { capture: true });
  window.addEventListener("pointercancel", handleCancel, { capture: true });
}

// src/winbox_loader.ts
import WinBoxModule from "winbox/src/js/winbox.js";
var customWinBoxConstructor;
function setWinBoxConstructor(ctor) {
  customWinBoxConstructor = ctor;
}
function resolveWinBoxConstructor() {
  if (customWinBoxConstructor) {
    return customWinBoxConstructor;
  }
  const globalWinBox = globalThis.WinBox;
  if (typeof globalWinBox === "function") {
    return globalWinBox;
  }
  const candidate = typeof WinBoxModule === "function" ? WinBoxModule : WinBoxModule?.default;
  if (typeof candidate === "function") {
    return candidate;
  }
  throw new Error(
    "WinBox constructor could not be resolved. Include winbox or pass `winboxConstructor` to installWinBoxPlugin()."
  );
}

// src/winbox_store.ts
var DEFAULT_RUNTIME_CONFIG = {
  interceptWebLinks: true,
  reuseWindowByUrl: true,
  showCellIcon: "all",
  defaultWidth: 820,
  defaultHeight: 540,
  constrainToSheet: true
};
var runtimeConfig = { ...DEFAULT_RUNTIME_CONFIG };
function configureWinBoxPlugin(options = {}) {
  runtimeConfig = {
    interceptWebLinks: options.interceptWebLinks ?? DEFAULT_RUNTIME_CONFIG.interceptWebLinks,
    reuseWindowByUrl: options.reuseWindowByUrl ?? DEFAULT_RUNTIME_CONFIG.reuseWindowByUrl,
    showCellIcon: options.showCellIcon ?? DEFAULT_RUNTIME_CONFIG.showCellIcon,
    defaultWidth: options.defaultWidth ?? DEFAULT_RUNTIME_CONFIG.defaultWidth,
    defaultHeight: options.defaultHeight ?? DEFAULT_RUNTIME_CONFIG.defaultHeight,
    constrainToSheet: options.constrainToSheet ?? DEFAULT_RUNTIME_CONFIG.constrainToSheet
  };
}
function getWinBoxPluginConfig() {
  return runtimeConfig;
}
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function resolveDimension(value, total, fallback) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(160, Math.min(value, total));
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.endsWith("%")) {
      const pct = parseFloat(trimmed.slice(0, -1));
      if (Number.isFinite(pct)) {
        return Math.max(160, Math.round(total * pct / 100));
      }
    }
    const parsed = parseFloat(trimmed);
    if (Number.isFinite(parsed)) {
      return Math.max(160, Math.min(parsed, total));
    }
  }
  return Math.max(160, Math.min(fallback, total));
}
var WinBoxStore = class extends stores.SpreadsheetStore {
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
    "syncTheme"
  ];
  state = proxy({
    windows: [],
    interceptWebLinks: runtimeConfig.interceptWebLinks,
    reuseWindowByUrl: runtimeConfig.reuseWindowByUrl,
    showCellIcon: runtimeConfig.showCellIcon
  });
  instances = /* @__PURE__ */ new Map();
  idCounter = 0;
  cascadeStep = 0;
  disposing = false;
  constructor(get) {
    super(get);
    this.onDispose(() => {
      this.disposeAllWindows();
    });
  }
  get windows() {
    return this.state.windows;
  }
  get activeWindowCount() {
    return this.state.windows.length;
  }
  get interceptWebLinks() {
    return this.state.interceptWebLinks;
  }
  get reuseWindowByUrl() {
    return this.state.reuseWindowByUrl;
  }
  get showCellIcon() {
    return this.state.showCellIcon;
  }
  hasWindowForCell(sheetId, col, row) {
    return this.state.windows.some(
      (w) => w.sourceCell?.sheetId === sheetId && w.sourceCell?.col === col && w.sourceCell?.row === row
    );
  }
  handle(cmd) {
    if (cmd.type === "UPDATE_COLOR_SCHEME") {
      this.syncTheme();
    }
  }
  setInterceptWebLinks(enabled) {
    this.state.interceptWebLinks = enabled;
  }
  toggleInterceptWebLinks() {
    this.state.interceptWebLinks = !this.state.interceptWebLinks;
  }
  syncTheme() {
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
  openFromUrl(rawUrl, overrides = {}, sourceCell) {
    const parsed = isWinBoxUrl(rawUrl) ? parseWinBoxUrl(rawUrl) : {
      url: isHttpUrl(rawUrl) ? rawUrl : withHttps(rawUrl)
    };
    this.openWindow({
      ...parsed,
      ...overrides,
      sourceCell: overrides.sourceCell ?? sourceCell
    });
  }
  openWindow(options) {
    cancelSpreadsheetPointerDrag();
    const normalizedUrl = options.url ? withHttps(options.url) : void 0;
    const shouldReuse = options.reuse ?? this.state.reuseWindowByUrl;
    if (shouldReuse && normalizedUrl && !options.html) {
      const existing = this.state.windows.find(
        (w) => w.url === normalizedUrl && !w.isHtml && Boolean(w.modal) === Boolean(options.modal)
      );
      if (existing) {
        const instance2 = this.instances.get(existing.id);
        if (instance2) {
          if (options.title) {
            existing.title = options.title;
            instance2.setTitle(options.title);
          }
          if (options.sourceCell) {
            existing.sourceCell = options.sourceCell;
          }
          if (options.split) {
            const bounds2 = this.getWorkspaceBounds();
            const rect = this.computeSplitRect(options.split, bounds2);
            instance2.resize(rect.width, rect.height).move(rect.x, rect.y);
          } else if (options.width !== void 0 || options.height !== void 0) {
            const bounds2 = this.getWorkspaceBounds();
            const newW = options.width !== void 0 ? resolveDimension(options.width, bounds2.width, instance2.width) : instance2.width;
            const newH = options.height !== void 0 ? resolveDimension(options.height, bounds2.height, instance2.height) : instance2.height;
            instance2.resize(newW, newH);
          }
          this.restoreAndFocusInstance(existing, instance2);
          return;
        }
      }
    }
    const WinBox = resolveWinBoxConstructor();
    const bounds = this.getWorkspaceBounds();
    const id = options.id || `wb-sheet-${++this.idCounter}`;
    const title = options.title || normalizedUrl || (options.html ? "HTML View" : "WinBox Window");
    const defaultW = resolveDimension(runtimeConfig.defaultWidth, bounds.width, 820);
    const defaultH = resolveDimension(runtimeConfig.defaultHeight, bounds.height, 540);
    let width = resolveDimension(options.width, bounds.width, defaultW);
    let height = resolveDimension(options.height, bounds.height, defaultH);
    let x;
    let y;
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
      x = options.x !== void 0 ? resolveDimension(options.x, bounds.width, bounds.left + offsetX) : Math.min(bounds.left + offsetX, maxLeft);
      y = options.y !== void 0 ? resolveDimension(options.y, bounds.height, bounds.top + offsetY) : Math.min(bounds.top + offsetY, maxTop);
    }
    const managed = {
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
      createdAt: Date.now()
    };
    const classes = [
      "wb-os-window",
      this.isDarkMode() ? "wb-os-dark" : "wb-os-light"
    ];
    if (options.className) {
      classes.push(options.className);
    }
    const constructorOptions = {
      id,
      title,
      url: normalizedUrl,
      html: normalizedUrl ? void 0 : options.html,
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
      }
    };
    constructorOptions.onrestore = () => {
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
  openLauncherDialog() {
    cancelSpreadsheetPointerDrag();
    const activeCell = this.getters.getActivePosition();
    const cellLink = this.getters.getEvaluatedCell(activeCell).link;
    const initialUrl = cellLink && isHttpUrl(cellLink.url) ? cellLink.url : "https://nextapps-de.github.io/winbox/";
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
        this.isDarkMode() ? "wb-os-dark" : "wb-os-light"
      ]
    });
    this.isolateHeaderControls(launcher);
    const form = launcher.body?.querySelector?.(`#${formId}`);
    if (form) {
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const data = new FormData(form);
        const rawTarget = String(data.get("target") || "").trim();
        const title = String(data.get("title") || "").trim() || void 0;
        const rawWidth = String(data.get("width") || "").trim() || void 0;
        const rawHeight = String(data.get("height") || "").trim() || void 0;
        const rawSplit = String(data.get("split") || "").trim();
        launcher.close();
        if (!rawTarget) {
          return;
        }
        const isHtml = rawTarget.startsWith("<");
        this.openWindow({
          url: isHtml ? void 0 : withHttps(rawTarget),
          html: isHtml ? rawTarget : void 0,
          title,
          width: rawWidth,
          height: rawHeight,
          split: rawSplit || void 0
        });
      });
    }
  }
  focusWindow(id) {
    const managed = this.state.windows.find((w) => w.id === id);
    const instance = this.instances.get(id);
    if (!managed || !instance) {
      return;
    }
    this.restoreAndFocusInstance(managed, instance);
  }
  closeWindow(id) {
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
  closeAll() {
    const ids = [...this.instances.keys()];
    for (const id of ids) {
      this.instances.get(id)?.close(true);
    }
    this.state.windows.splice(0, this.state.windows.length);
  }
  minimizeAll() {
    for (const managed of this.state.windows) {
      const instance = this.instances.get(managed.id);
      if (instance && !instance.min) {
        instance.minimize(true);
      }
      managed.minimized = true;
      managed.maximized = false;
    }
  }
  restoreAll() {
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
  tileWindows() {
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
  cascadeWindows() {
    const openWindows = this.state.windows.filter((w2) => this.instances.has(w2.id));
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
  togglePinWindow(id) {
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
  restoreAndFocusInstance(managed, instance) {
    if (instance.min || instance.max) {
      instance.minimize(false);
    }
    instance.show();
    instance.focus();
    managed.minimized = false;
  }
  getDomElement(instance) {
    return instance.window || instance.dom;
  }
  isolateHeaderControls(instance) {
    const controlBar = this.getDomElement(instance)?.querySelector?.(".wb-control");
    if (!controlBar) {
      return;
    }
    const stopControlDrag = (ev) => {
      ev.stopPropagation();
      if (ev.cancelable) {
        ev.preventDefault();
      }
    };
    controlBar.addEventListener("mousedown", stopControlDrag);
    controlBar.addEventListener("pointerdown", stopControlDrag);
    controlBar.addEventListener("touchstart", stopControlDrag, { passive: false });
  }
  attachCustomControls(instance, managed) {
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
              sheetIdTo: cell.sheetId
            });
          }
          this.model.selection.selectCell(cell.col, cell.row);
        }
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
      }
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
        }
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
        }
      });
      this.setControlTitle(instance, "wb-ctrl-reload", "Reload");
    }
  }
  setControlTitle(instance, className, title) {
    const el = this.getDomElement(instance)?.querySelector?.(`.${className}`);
    if (el) {
      el.title = title;
    }
  }
  isDarkMode() {
    try {
      return Boolean(this.getters.isDarkMode());
    } catch {
      return false;
    }
  }
  computeSplitRect(split, bounds) {
    const halfW = Math.max(200, Math.floor(bounds.width / 2));
    const halfH = Math.max(160, Math.floor(bounds.height / 2));
    switch (split) {
      case "right":
        return {
          x: bounds.left + bounds.width - halfW,
          y: bounds.top,
          width: halfW,
          height: bounds.height
        };
      case "left":
        return {
          x: bounds.left,
          y: bounds.top,
          width: halfW,
          height: bounds.height
        };
      case "top":
        return {
          x: bounds.left,
          y: bounds.top,
          width: bounds.width,
          height: halfH
        };
      case "bottom":
        return {
          x: bounds.left,
          y: bounds.top + bounds.height - halfH,
          width: bounds.width,
          height: halfH
        };
    }
  }
  getWorkspaceBounds() {
    const viewportW = typeof window !== "undefined" && window.innerWidth > 0 ? window.innerWidth : 1280;
    const viewportH = typeof window !== "undefined" && window.innerHeight > 0 ? window.innerHeight : 720;
    if (!runtimeConfig.constrainToSheet || typeof document === "undefined") {
      return {
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: viewportW,
        height: viewportH
      };
    }
    const rootEl = document.querySelector(".o-spreadsheet");
    if (!rootEl) {
      return {
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: viewportW,
        height: viewportH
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
        height: viewportH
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
      height: Math.max(240, bottomEdge - top)
    };
  }
  disposeAllWindows() {
    this.disposing = true;
    try {
      for (const instance of this.instances.values()) {
        try {
          instance.close(true);
        } catch {
        }
      }
      this.instances.clear();
      this.state.windows.splice(0, this.state.windows.length);
    } finally {
      this.disposing = false;
    }
  }
};

// src/components/topbar_badge.ts
var WinBoxTopbarBadge = class extends compatibility.Component {
  static template = xml`
    <div
      t-if="this.winBoxStore.windows.length > 0"
      class="o-wb-topbar-badge d-flex align-items-center gap-1 px-2 py-1 rounded border"
      t-on-pointerdown.stop.prevent=""
      t-on-mousedown.stop.prevent=""
      title="WinBox Windows">
      <span
        class="o-wb-topbar-badge-main d-flex align-items-center gap-1"
        role="button"
        title="Tile / Restore open WinBox windows"
        t-on-click.stop="this.onBadgeClick">
        <span class="o-wb-badge-icon" aria-hidden="true">🪟</span>
        <span class="o-wb-badge-count" t-esc="this.winBoxStore.windows.length"/>
      </span>
      <button
        type="button"
        class="o-wb-topbar-badge-close border-0 bg-transparent p-0 ms-1"
        title="Close all WinBox windows"
        t-on-click.stop="this.onCloseAll">
        ✕
      </button>
    </div>
  `;
  winBoxStore;
  setup() {
    this.winBoxStore = stores2.useStore(WinBoxStore);
  }
  onBadgeClick() {
    const allMinimized = this.winBoxStore.windows.every((w) => w.minimized);
    if (allMinimized) {
      this.winBoxStore.restoreAll();
    } else {
      this.winBoxStore.tileWindows();
    }
  }
  onCloseAll() {
    this.winBoxStore.closeAll();
  }
};

// src/functions.ts
import {
  helpers,
  isMatrix,
  links
} from "@odoo/o-spreadsheet";
function asScalar(argVal) {
  if (isMatrix(argVal)) {
    return argVal[0]?.[0];
  }
  return argVal;
}
function parseOptionalDimension(argVal) {
  const scalar = asScalar(argVal);
  if (!scalar || scalar.value === null || scalar.value === void 0 || scalar.value === "") {
    return void 0;
  }
  const str = helpers.toString(scalar).trim();
  if (!str) {
    return void 0;
  }
  if (/^\d+(\.\d+)?$/.test(str)) {
    return Number(str);
  }
  return str;
}
var WINBOX_FUNCTION = {
  description: "Creates a clickable spreadsheet link that opens a URL or HTML view inside a floating WinBox window.",
  args: [
    helpers.arg("url (string)", "The target URL (or inline HTML prefixed with 'html:' or '<...') to open in WinBox."),
    helpers.arg("link_label (string, optional)", "The display label shown in the cell and window title."),
    helpers.arg("width (string, optional)", "Initial window width in pixels (e.g. 820) or percentage (e.g. '60%')."),
    helpers.arg("height (string, optional)", "Initial window height in pixels (e.g. 540) or percentage (e.g. '70%')."),
    helpers.arg("options (string, optional)", "Space/comma separated flags: modal, max, min, fullscreen, split-right, split-left, split-top, split-bottom, new, bg=#hex.")
  ],
  compute: function(url, linkLabel, width, height, options) {
    const rawTarget = helpers.toString(asScalar(url)).trim();
    const scalarLabel = asScalar(linkLabel);
    const rawLabel = scalarLabel ? helpers.toString(scalarLabel).trim() : "";
    const parsedWidth = parseOptionalDimension(width);
    const parsedHeight = parseOptionalDimension(height);
    const scalarOptions = asScalar(options);
    const rawOptions = scalarOptions ? helpers.toString(scalarOptions).trim() : "";
    if (!rawTarget) {
      return { value: rawLabel };
    }
    const isInlineHtml = rawTarget.toLowerCase().startsWith("html:") || rawTarget.startsWith("<");
    const htmlContent = isInlineHtml ? rawTarget.toLowerCase().startsWith("html:") ? rawTarget.slice(5).trim() : rawTarget : void 0;
    const normalizedUrl = isInlineHtml ? void 0 : withHttps(rawTarget);
    const displayLabel = sanitizeLinkLabel(
      rawLabel || normalizedUrl || "Open HTML Window"
    );
    const winboxUrl = buildWinBoxUrl({
      url: normalizedUrl,
      html: htmlContent,
      title: rawLabel || normalizedUrl || "HTML View",
      width: parsedWidth,
      height: parsedHeight,
      options: rawOptions || void 0
    });
    return { value: links.markdownLink(displayLabel, winboxUrl) };
  },
  isExported: false
};
var WINBOX_HTML_FUNCTION = {
  description: "Creates a clickable cell link that renders custom HTML inside a floating WinBox window.",
  args: [
    helpers.arg("html (string)", "HTML markup to render inside the WinBox window body."),
    helpers.arg("title (string, optional)", "Window title and cell display label."),
    helpers.arg("width (string, optional)", "Initial window width in pixels or percentage."),
    helpers.arg("height (string, optional)", "Initial window height in pixels or percentage."),
    helpers.arg("options (string, optional)", "Space/comma separated flags: modal, max, min, fullscreen, split-right, split-left, split-top, split-bottom, new, bg=#hex.")
  ],
  compute: function(html, title, width, height, options) {
    const rawHtml = helpers.toString(asScalar(html));
    const scalarTitle = asScalar(title);
    const rawTitle = scalarTitle ? helpers.toString(scalarTitle).trim() : "";
    const parsedWidth = parseOptionalDimension(width);
    const parsedHeight = parseOptionalDimension(height);
    const scalarOptions = asScalar(options);
    const rawOptions = scalarOptions ? helpers.toString(scalarOptions).trim() : "";
    if (!rawHtml.trim()) {
      return { value: rawTitle };
    }
    const displayLabel = sanitizeLinkLabel(rawTitle || "HTML View");
    const winboxUrl = buildWinBoxUrl({
      html: rawHtml,
      title: displayLabel,
      width: parsedWidth,
      height: parsedHeight,
      options: rawOptions || void 0
    });
    return { value: links.markdownLink(displayLabel, winboxUrl) };
  },
  isExported: false
};

// src/menus_and_icons.ts
import { registries, stores as stores3 } from "@odoo/o-spreadsheet";

// src/winbox_ui_plugin.ts
import { UIPlugin } from "@odoo/o-spreadsheet";
var WinBoxUIPlugin = class extends UIPlugin {
  static getters = ["isWinBoxPluginInstalled", "getCellWinBoxOptions"];
  isWinBoxPluginInstalled() {
    return true;
  }
  getCellWinBoxOptions(position) {
    const cell = this.getters.getEvaluatedCell(position);
    const link = cell?.link;
    if (!link) {
      return void 0;
    }
    if (isWinBoxUrl(link.url)) {
      return {
        ...parseWinBoxUrl(link.url),
        title: parseWinBoxUrl(link.url).title || link.label,
        sourceCell: position
      };
    }
    if (isHttpUrl(link.url)) {
      return {
        url: link.url,
        title: link.label || link.url,
        sourceCell: position
      };
    }
    return void 0;
  }
};

// src/menus_and_icons.ts
var REGISTRY_KEYS = {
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
  topbarComponent: "winbox_topbar_badge"
};
var WINBOX_CELL_SVG = {
  name: "winbox_window_icon",
  width: 18,
  height: 18,
  paths: [
    {
      path: "M3 4.5A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 3 13.5v-9Zm1.5.5v1.5h9V5h-9Zm0 3v5.5h9V8h-9Z",
      fillColor: "#1d4ed8"
    }
  ]
};
var WINBOX_CELL_HOVER_SVG = {
  name: "winbox_window_icon_hover",
  width: 18,
  height: 18,
  paths: [
    {
      path: "M3 4.5A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 3 13.5v-9Zm1.5.5v1.5h9V5h-9Zm0 3v5.5h9V8h-9Z",
      fillColor: "#1e40af"
    }
  ]
};
function getActiveCellTarget(env) {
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
        externalUrl: parsed.url
      };
    }
    if (isHttpUrl(url)) {
      return {
        position,
        linkUrl: url,
        title: evaluated.link.label || url,
        externalUrl: url
      };
    }
  }
  const rawText = typeof evaluated.value === "string" ? evaluated.value.trim() : "";
  if (isHttpUrl(rawText) || isWinBoxUrl(rawText)) {
    return {
      position,
      linkUrl: rawText,
      externalUrl: isHttpUrl(rawText) ? rawText : parseWinBoxUrl(rawText).url
    };
  }
  if (rawText.startsWith("<") && rawText.endsWith(">")) {
    return {
      position,
      rawHtml: rawText,
      title: "Cell HTML"
    };
  }
  return { position };
}
function openCellInWinBox(env, position, split) {
  const winBoxStore = env.getStore(WinBoxStore);
  const evaluated = env.model.getters.getEvaluatedCell(position);
  if (evaluated.link) {
    winBoxStore.openFromUrl(
      evaluated.link.url,
      {
        title: isWinBoxUrl(evaluated.link.url) ? parseWinBoxUrl(evaluated.link.url).title || evaluated.link.label : evaluated.link.label,
        ...split ? { split } : {}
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
      ...split ? { split } : {},
      sourceCell: position
    });
  }
}
function installWinBoxPlugin(options = {}) {
  setWinBoxConstructor(options.winboxConstructor);
  configureWinBoxPlugin(options);
  installPointerGuard();
  registries.featurePluginRegistry.replace(REGISTRY_KEYS.uiPlugin, WinBoxUIPlugin);
  stores3.globalStores.replace(REGISTRY_KEYS.store, WinBoxStore);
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
      isUrlEditable: true
    }),
    urlRepresentation: (url) => formatWinBoxUrlRepresentation(url),
    open: (url, env) => {
      const store = env.getStore(WinBoxStore);
      const parsed = parseWinBoxUrl(url);
      const activePos = env.model.getters.getActivePosition();
      const activeLink = env.model.getters.getEvaluatedCell(activePos).link;
      const sourceCell = activeLink?.url === url ? activePos : void 0;
      store.openFromUrl(url, { title: parsed.title || activeLink?.label }, sourceCell);
    }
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
        isUrlEditable: true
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
      const sourceCell = activeLink?.url === url ? activePos : void 0;
      store.openFromUrl(url, { title: activeLink?.label || url }, sourceCell);
    }
  });
  registries.iconsOnCellRegistry.replace(REGISTRY_KEYS.cellIcon, (getters, position) => {
    const mode = getWinBoxPluginConfig().showCellIcon;
    if (mode === "none") {
      return void 0;
    }
    const cell = getters.getEvaluatedCell(position);
    if (!cell?.link) {
      return void 0;
    }
    const isWinBox = isWinBoxUrl(cell.link.url);
    if (mode === "winbox" && !isWinBox) {
      return void 0;
    }
    if (!isWinBox && !isHttpUrl(cell.link.url)) {
      return void 0;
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
      }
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
    }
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
    }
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
    }
  });
  registries.topbarMenuRegistry.replace(REGISTRY_KEYS.topbarMenu, {
    name: "Windows",
    sequence: 65,
    isReadonlyAllowed: true,
    isEnabledOnLockedSheet: true,
    children: [
      {
        id: "winbox_launcher",
        name: "Open URL / HTML in WinBox\u2026",
        sequence: 10,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        execute: (env) => env.getStore(WinBoxStore).openLauncherDialog()
      },
      {
        id: "winbox_toggle_intercept",
        name: "Open Cell Web Links in WinBox",
        sequence: 20,
        separator: true,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isActive: (env) => env.getStore(WinBoxStore).interceptWebLinks,
        execute: (env) => env.getStore(WinBoxStore).toggleInterceptWebLinks()
      },
      {
        id: "winbox_tile",
        name: "Tile Windows",
        sequence: 30,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).tileWindows()
      },
      {
        id: "winbox_cascade",
        name: "Cascade Windows",
        sequence: 40,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).cascadeWindows()
      },
      {
        id: "winbox_minimize_all",
        name: "Minimize All",
        sequence: 50,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).minimizeAll()
      },
      {
        id: "winbox_restore_all",
        name: "Restore All",
        sequence: 60,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).restoreAll()
      },
      {
        id: "winbox_close_all",
        name: "Close All Windows",
        sequence: 70,
        separator: true,
        isReadonlyAllowed: true,
        isEnabledOnLockedSheet: true,
        isEnabled: (env) => env.getStore(WinBoxStore).windows.length > 0,
        execute: (env) => env.getStore(WinBoxStore).closeAll()
      },
      (env) => {
        const store = env.getStore(WinBoxStore);
        return store.windows.map((win, idx) => ({
          id: `winbox_active_${win.id}`,
          name: `${win.minimized ? "\u25AD " : "\u25A3 "}${win.title}`,
          sequence: 100 + idx,
          isReadonlyAllowed: true,
          isEnabledOnLockedSheet: true,
          execute: (childEnv) => {
            childEnv.getStore(WinBoxStore).focusWindow(win.id);
          }
        }));
      }
    ]
  });
  registries.topbarComponentRegistry.replace(REGISTRY_KEYS.topbarComponent, {
    component: WinBoxTopbarBadge,
    isVisible: (env) => env.getStore(WinBoxStore).windows.length > 0,
    sequence: 5
  });
}
function uninstallWinBoxPlugin() {
  uninstallPointerGuard();
  setWinBoxConstructor(void 0);
  registries.featurePluginRegistry.remove(REGISTRY_KEYS.uiPlugin);
  stores3.globalStores.remove(REGISTRY_KEYS.store);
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
export {
  WINBOX_FUNCTION,
  WINBOX_HTML_FUNCTION,
  WINBOX_SCHEME_PREFIX,
  WinBoxStore,
  WinBoxTopbarBadge,
  WinBoxUIPlugin,
  applyOptionFlags,
  buildWinBoxUrl,
  cancelSpreadsheetPointerDrag,
  configureWinBoxPlugin,
  formatWinBoxUrlRepresentation,
  getWinBoxPluginConfig,
  installPointerGuard,
  installWinBoxPlugin,
  isHttpUrl,
  isWinBoxUrl,
  parseWinBoxUrl,
  resolveWinBoxConstructor,
  runAfterPointerRelease,
  sanitizeLinkLabel,
  setWinBoxConstructor,
  uninstallPointerGuard,
  uninstallWinBoxPlugin,
  withHttps
};
//# sourceMappingURL=index.esm.js.map
