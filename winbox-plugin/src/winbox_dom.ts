import {
  WinBoxConstructor,
  WinBoxInstance,
  WinBoxManagedWindow,
  WinBoxSourceCell,
  WinBoxSplitMode,
  WinBoxWindowOptions,
} from "./types";
import { withHttps } from "./url_scheme";
import { WorkspaceBounds } from "./winbox_layout";

export interface CustomControlCallbacks {
  onLocateCell: (cell: WinBoxSourceCell) => void;
  onTogglePin: (windowId: string) => void;
}

export interface LauncherDialogParams {
  WinBox: WinBoxConstructor;
  bounds: WorkspaceBounds;
  initialUrl: string;
  isDarkMode: boolean;
  onSubmit: (options: WinBoxWindowOptions) => void;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * `winbox.bundle.min.js` renames internal `this.dom` to `this.g` and exposes
 * the root element via `instance.window`. Always prefer `window` with fallback to `dom`.
 */
export function getWinBoxDomElement(instance: WinBoxInstance): HTMLElement | undefined {
  return instance.window || instance.dom;
}

export function isolateHeaderControls(instance: WinBoxInstance): void {
  const controlBar = getWinBoxDomElement(instance)?.querySelector?.(".wb-control") as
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

export function setControlTitle(instance: WinBoxInstance, className: string, title: string): void {
  const el = getWinBoxDomElement(instance)?.querySelector?.(`.${className}`) as
    | HTMLElement
    | null
    | undefined;
  if (el) {
    el.title = title;
  }
}

function addHeaderControl(
  instance: WinBoxInstance,
  className: string,
  title: string,
  onClick: () => void
): void {
  instance.addControl({
    index: 0,
    class: className,
    click: (event) => {
      event.stopPropagation();
      event.preventDefault();
      onClick();
    },
  });
  setControlTitle(instance, className, title);
}

export function attachWinBoxControls(
  instance: WinBoxInstance,
  managed: WinBoxManagedWindow,
  callbacks: CustomControlCallbacks
): void {
  isolateHeaderControls(instance);
  if (typeof instance.addControl !== "function") {
    return;
  }

  if (managed.sourceCell) {
    addHeaderControl(instance, "wb-ctrl-locate", "Jump to source cell", () => {
      if (managed.sourceCell) {
        callbacks.onLocateCell(managed.sourceCell);
      }
    });
  }

  addHeaderControl(instance, "wb-ctrl-pin", "Pin window on top", () => {
    callbacks.onTogglePin(managed.id);
  });

  if (managed.url) {
    addHeaderControl(instance, "wb-ctrl-external", "Open in browser tab", () => {
      if (managed.url) {
        window.open(managed.url, "_blank", "noopener,noreferrer");
      }
    });

    addHeaderControl(instance, "wb-ctrl-reload", "Reload", () => {
      if (managed.url) {
        instance.setUrl(managed.url);
      }
    });
  }
}

function buildLauncherHtml(formId: string, initialUrl: string): string {
  return `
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
}

export function openWinBoxLauncherDialog(params: LauncherDialogParams): void {
  const { WinBox, bounds, initialUrl, isDarkMode, onSubmit } = params;
  const formId = `wb-launcher-${Date.now()}`;
  const width = Math.min(480, bounds.width);
  const height = Math.min(310, bounds.height);

  const launcher = new WinBox({
    title: "Open in WinBox",
    html: buildLauncherHtml(formId, initialUrl),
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
      isDarkMode ? "wb-os-dark" : "wb-os-light",
    ],
  });
  isolateHeaderControls(launcher);

  const form = launcher.body?.querySelector?.(`#${formId}`) as HTMLFormElement | null;
  if (!form) {
    return;
  }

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
    onSubmit({
      url: isHtml ? undefined : withHttps(rawTarget),
      html: isHtml ? rawTarget : undefined,
      title,
      width: rawWidth,
      height: rawHeight,
      split: rawSplit || undefined,
    });
  });
}
