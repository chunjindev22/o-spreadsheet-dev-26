import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { JSDOM } from "jsdom";

// Setup JSDOM globals before importing o-spreadsheet / winbox-plugin
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
  url: "http://localhost/",
});
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
(globalThis as any).HTMLElement = dom.window.HTMLElement;
(globalThis as any).HTMLFormElement = dom.window.HTMLFormElement;
(globalThis as any).Node = dom.window.Node;
(globalThis as any).MouseEvent = dom.window.MouseEvent;
if (!(globalThis as any).ResizeObserver) {
  (globalThis as any).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

import { Model, links, registries, stores } from "@odoo/o-spreadsheet";
import {
  WinBoxConstructor,
  WinBoxConstructorOptions,
  WinBoxInstance,
  WinBoxStore,
  buildWinBoxUrl,
  formatWinBoxUrlRepresentation,
  installWinBoxPlugin,
  parseWinBoxUrl,
  uninstallWinBoxPlugin,
} from "../src/index";

class MockWinBox implements WinBoxInstance {
  static instances: MockWinBox[] = [];

  id: string;
  dom: HTMLElement;
  window: HTMLElement;
  body: HTMLElement;
  min = false;
  max = false;
  full = false;
  hidden = false;
  focused = true;
  x = 0;
  y = 0;
  width = 800;
  height = 500;
  title = "";
  url?: string;
  html?: string;
  controls: Array<{ class: string; click?: (ev: MouseEvent, wb: WinBoxInstance) => void }> = [];
  classes = new Set<string>();
  params: WinBoxConstructorOptions;

  constructor(titleOrParams?: string | WinBoxConstructorOptions, maybeParams?: WinBoxConstructorOptions) {
    const params: WinBoxConstructorOptions =
      typeof titleOrParams === "string"
        ? { ...(maybeParams || {}), title: titleOrParams }
        : titleOrParams || {};

    this.params = params;
    this.id = params.id || `mock-wb-${MockWinBox.instances.length + 1}`;
    this.title = params.title || "";
    this.url = params.url;
    this.html = params.html;
    this.width = typeof params.width === "number" ? params.width : 800;
    this.height = typeof params.height === "number" ? params.height : 500;
    this.x = typeof params.x === "number" ? params.x : 0;
    this.y = typeof params.y === "number" ? params.y : 0;
    this.min = Boolean(params.min);
    this.max = Boolean(params.max);

    this.dom = document.createElement("div");
    this.dom.id = this.id;
    this.dom.className = "winbox";
    this.window = this.dom;
    const header = document.createElement("div");
    header.className = "wb-header";
    const controlBar = document.createElement("div");
    controlBar.className = "wb-control";
    const closeBtn = document.createElement("span");
    closeBtn.className = "wb-close";
    controlBar.appendChild(closeBtn);
    header.appendChild(controlBar);
    this.dom.appendChild(header);
    this.body = document.createElement("div");
    this.body.className = "wb-body";
    if (params.html) {
      this.body.innerHTML = params.html;
    }
    this.dom.appendChild(this.body);

    const classList = Array.isArray(params.class)
      ? params.class
      : params.class
      ? params.class.split(/\s+/)
      : [];
    classList.forEach((c) => this.classes.add(c));

    MockWinBox.instances.push(this);
  }

  setTitle(title: string) {
    this.title = title;
    return this;
  }

  setUrl(url: string) {
    this.url = url;
    return this;
  }

  setBackground() {
    return this;
  }

  mount() {
    return this;
  }

  unmount() {
    return this;
  }

  focus() {
    this.focused = true;
    this.params.onfocus?.call(this);
    return this;
  }

  blur() {
    this.focused = false;
    return this;
  }

  hide() {
    this.hidden = true;
    return this;
  }

  show() {
    this.hidden = false;
    return this;
  }

  minimize(state = true) {
    this.min = state;
    if (state) {
      this.params.onminimize?.call(this);
    } else {
      (this.params as any).onrestore?.call(this);
    }
    return this;
  }

  maximize(state = true) {
    this.max = state;
    if (state) {
      this.params.onmaximize?.call(this);
    } else {
      (this.params as any).onrestore?.call(this);
    }
    return this;
  }

  fullscreen(state = true) {
    this.full = state;
    if (state) {
      this.params.onfullscreen?.call(this);
    }
    return this;
  }

  resize(width?: number | string, height?: number | string) {
    if (typeof width === "number") this.width = width;
    if (typeof height === "number") this.height = height;
    return this;
  }

  move(x?: number | string, y?: number | string) {
    if (typeof x === "number") this.x = x;
    if (typeof y === "number") this.y = y;
    return this;
  }

  close(force?: boolean) {
    const cancel = this.params.onclose?.call(this, force);
    if (cancel) {
      return true;
    }
    this.dom.remove();
    return false;
  }

  addClass(classname: string) {
    this.classes.add(classname);
    return this;
  }

  removeClass(classname: string) {
    this.classes.delete(classname);
    return this;
  }

  toggleClass(classname: string) {
    if (this.classes.has(classname)) {
      this.classes.delete(classname);
    } else {
      this.classes.add(classname);
    }
    return this;
  }

  addControl(control: { class: string; click?: (ev: MouseEvent, wb: WinBoxInstance) => void }) {
    const span = document.createElement("span");
    span.className = control.class;
    if (control.click) {
      span.addEventListener("click", (ev) => control.click!(ev as MouseEvent, this));
    }
    const root = this.window || this.dom;
    const controlBar = root.querySelector(".wb-control") || root;
    controlBar.appendChild(span);
    this.controls.push(control);
    return this;
  }

  removeControl(classname: string) {
    this.controls = this.controls.filter((c) => c.class !== classname);
    return this;
  }
}

function createEnvWithStore(model: Model) {
  const container = new stores.DependencyContainer();
  container.inject(stores.ModelStore, model);
  const store = container.get(WinBoxStore);
  const env = {
    model,
    getStore: (StoreClass: any) => container.get(StoreClass),
  } as any;
  return { container, store, env };
}

describe("o-spreadsheet WinBox Plugin", () => {
  beforeEach(() => {
    MockWinBox.instances = [];
    installWinBoxPlugin({
      winboxConstructor: MockWinBox as unknown as WinBoxConstructor,
      interceptWebLinks: true,
      reuseWindowByUrl: true,
      showCellIcon: "all",
      constrainToSheet: false,
    });
  });

  afterEach(() => {
    uninstallWinBoxPlugin();
    vi.restoreAllMocks();
  });

  it("registers plugin idempotently and cleans up on uninstall", () => {
    installWinBoxPlugin({
      winboxConstructor: MockWinBox as unknown as WinBoxConstructor,
    });

    expect(registries.featurePluginRegistry.contains("winbox_ui")).toBe(true);
    expect(registries.functionRegistry.contains("WINBOX")).toBe(true);
    expect(registries.functionRegistry.contains("WINBOX.HTML")).toBe(true);
    expect(registries.urlRegistry.contains("winbox_scheme")).toBe(true);
    expect(registries.iconsOnCellRegistry.contains("winbox_cell_icon")).toBe(true);
    expect(registries.topbarMenuRegistry.contains("winbox")).toBe(true);
    expect(registries.topbarComponentRegistry.contains("winbox_topbar_badge")).toBe(true);

    const model = new Model();
    expect((model.getters as any).isWinBoxPluginInstalled()).toBe(true);

    uninstallWinBoxPlugin();
    expect(registries.featurePluginRegistry.contains("winbox_ui")).toBe(false);
    expect(registries.functionRegistry.contains("WINBOX")).toBe(false);
    expect(registries.urlRegistry.contains("winbox_scheme")).toBe(false);
  });

  it("encodes and parses winbox:// URLs safely even with parentheses and multiline HTML", () => {
    const rawHtml = "<div>\n  <h1>Hello (World)</h1>\n</div>";
    const built = buildWinBoxUrl({
      html: rawHtml,
      title: "Demo (Test)",
      width: 700,
      height: "60%",
      options: "split-right, modal",
    });

    expect(built).not.toContain("(");
    expect(built).not.toContain(")");
    expect(built).not.toContain("\n");

    const parsed = parseWinBoxUrl(built);
    expect(parsed.html).toBe(rawHtml);
    expect(parsed.title).toBe("Demo (Test)");
    expect(parsed.width).toBe(700);
    expect(parsed.height).toBe("60%");
    expect(parsed.split).toBe("right");
    expect(parsed.modal).toBe(true);

    expect(formatWinBoxUrlRepresentation(built)).toContain("Demo (Test)");
  });

  it("evaluates =WINBOX() and =WINBOX.HTML() formulas into clickable cell links", () => {
    const model = new Model();
    const sheetId = model.getters.getActiveSheetId();

    model.dispatch("UPDATE_CELL", {
      sheetId,
      col: 0,
      row: 0,
      content: '=WINBOX("https://example.com/app(1)", "Open App", 900, 620, "split-right")',
    });
    model.dispatch("UPDATE_CELL", {
      sheetId,
      col: 0,
      row: 1,
      content: '=WINBOX.HTML("<p>Revenue: $100</p>", "KPI Card", 420, 280)',
    });

    const cellA1 = model.getters.getEvaluatedCell({ sheetId, col: 0, row: 0 });
    expect(cellA1.link?.label).toBe("Open App");
    expect(cellA1.link?.url.startsWith("winbox://open?")).toBe(true);

    const parsedA1 = (model.getters as any).getCellWinBoxOptions({ sheetId, col: 0, row: 0 });
    expect(parsedA1.url).toBe("https://example.com/app(1)");
    expect(parsedA1.width).toBe(900);
    expect(parsedA1.height).toBe(620);
    expect(parsedA1.split).toBe("right");

    const cellA2 = model.getters.getEvaluatedCell({ sheetId, col: 0, row: 1 });
    expect(cellA2.link?.label).toBe("KPI Card");

    const { container, store, env } = createEnvWithStore(model);
    links.openLink(cellA1.link!, env);
    expect(store.windows).toHaveLength(1);
    expect(MockWinBox.instances[0].url).toBe("https://example.com/app(1)");
    expect(MockWinBox.instances[0].title).toBe("Open App");

    links.openLink(cellA2.link!, env);
    expect(store.windows).toHaveLength(2);
    expect(MockWinBox.instances[1].html).toBe("<p>Revenue: $100</p>");

    container.dispose();
    expect(store.windows).toHaveLength(0);
  });

  it("routes http(s) links to WinBox when enabled and falls back to window.open on middle-click or disabled", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const model = new Model();
    const sheetId = model.getters.getActiveSheetId();
    model.dispatch("UPDATE_CELL", {
      sheetId,
      col: 0,
      row: 0,
      content: '=HYPERLINK("https://nextapps-de.github.io/winbox/", "WinBox")',
    });

    const { container, store, env } = createEnvWithStore(model);
    const link = model.getters.getEvaluatedCell({ sheetId, col: 0, row: 0 }).link!;

    links.openLink(link, env, false);
    expect(MockWinBox.instances).toHaveLength(1);
    expect(openSpy).not.toHaveBeenCalled();

    // Reuse existing window with same URL
    links.openLink(link, env, false);
    expect(MockWinBox.instances).toHaveLength(1);

    // Middle-click opens external tab
    links.openLink(link, env, true);
    expect(openSpy).toHaveBeenCalledWith(
      "https://nextapps-de.github.io/winbox/",
      "_blank",
      "noopener,noreferrer"
    );

    // Disable interception
    store.setInterceptWebLinks(false);
    links.openLink(link, env, false);
    expect(openSpy).toHaveBeenCalledTimes(2);

    container.dispose();
  });

  it("supports custom controls (pin, locate source cell, reload), tiling, theme sync, and close lifecycle", () => {
    const model = new Model();
    const sheetId = model.getters.getActiveSheetId();
    const { container, store } = createEnvWithStore(model);

    store.openWindow({
      url: "https://example.com/a",
      title: "Window A",
      sourceCell: { sheetId, col: 2, row: 4 },
    });
    store.openWindow({
      url: "https://example.com/b",
      title: "Window B",
    });

    expect(store.windows).toHaveLength(2);
    const wbA = MockWinBox.instances[0];
    expect(wbA.classes.has("wb-os-light")).toBe(true);

    // Sync dark mode via command
    model.dispatch("UPDATE_COLOR_SCHEME", { colorScheme: "dark" });
    expect(wbA.classes.has("wb-os-dark")).toBe(true);

    // Pin control
    const pinCtrl = wbA.controls.find((c) => c.class === "wb-ctrl-pin");
    expect(pinCtrl).toBeDefined();
    pinCtrl!.click!(new MouseEvent("click"), wbA);
    expect(store.windows[0].pinned).toBe(true);
    expect(wbA.classes.has("wb-os-pinned")).toBe(true);

    // Locate source cell control
    const locateCtrl = wbA.controls.find((c) => c.class === "wb-ctrl-locate");
    expect(locateCtrl).toBeDefined();
    locateCtrl!.click!(new MouseEvent("click"), wbA);
    expect(model.getters.getActivePosition()).toEqual({ sheetId, col: 2, row: 4 });

    // Minimize / restore / tile
    store.minimizeAll();
    expect(store.windows.every((w) => w.minimized)).toBe(true);
    store.tileWindows();
    expect(store.windows.every((w) => !w.minimized)).toBe(true);

    // Closing one window via WinBox.close() updates store state
    wbA.close();
    expect(store.windows).toHaveLength(1);
    expect(store.windows[0].title).toBe("Window B");

    container.dispose();
    expect(store.windows).toHaveLength(0);
  });

  it("cancels spreadsheet drag on pointerdown cell-icon click and defers WinBox open until pointerup", () => {
    const model = new Model();
    const sheetId = model.getters.getActiveSheetId();
    model.dispatch("UPDATE_CELL", {
      sheetId,
      col: 0,
      row: 0,
      content: '=WINBOX("https://example.com", "Open App")',
    });

    const { container, store, env } = createEnvWithStore(model);
    const icon = registries.iconsOnCellRegistry
      .get("winbox_cell_icon")(model.getters, { sheetId, col: 0, row: 0 });
    expect(icon?.onClick).toBeDefined();

    // Simulate o-spreadsheet startDnd registering a capture pointerup listener on pointerdown
    let dndCancelled = false;
    window.addEventListener(
      "pointerup",
      () => {
        dndCancelled = true;
      },
      { once: true, capture: true }
    );

    const sheetEl = document.createElement("div");
    sheetEl.className = "o-spreadsheet";
    document.body.appendChild(sheetEl);

    sheetEl.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: 50, clientY: 50 })
    );
    expect(document.body.classList.contains("wb-sheet-pointer-active")).toBe(true);

    icon!.onClick!({ sheetId, col: 0, row: 0 }, env);

    // Synthetic pointerup immediately cancels o-spreadsheet's drag, while WinBox waits for real pointerup
    expect(dndCancelled).toBe(true);
    expect(store.windows).toHaveLength(0);

    // Real pointerup within threshold opens WinBox and clears wb-sheet-pointer-active
    window.dispatchEvent(
      new MouseEvent("pointerup", { bubbles: true, cancelable: true, clientX: 52, clientY: 51 })
    );
    expect(document.body.classList.contains("wb-sheet-pointer-active")).toBe(false);
    expect(store.windows).toHaveLength(1);

    // If pointer actually dragged far (> 12px), WinBox must NOT open on release
    sheetEl.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 })
    );
    icon!.onClick!({ sheetId, col: 0, row: 0 }, env);
    window.dispatchEvent(
      new MouseEvent("pointerup", { bubbles: true, cancelable: true, clientX: 150, clientY: 150 })
    );
    expect(store.windows).toHaveLength(1);

    sheetEl.remove();
    container.dispose();
  });

  it("prevents pointerdown/mousedown on .wb-control buttons from bubbling into drag handlers", () => {
    const model = new Model();
    const { container, store } = createEnvWithStore(model);

    store.openWindow({
      url: "https://example.com/test",
      title: "Control Isolation",
    });

    const wb = MockWinBox.instances[0];
    const header = wb.dom.querySelector(".wb-header")!;
    const closeBtn = wb.dom.querySelector(".wb-close")!;
    const pinBtn = wb.dom.querySelector(".wb-ctrl-pin")!;

    let headerSawMouseDown = false;
    let headerSawPointerDown = false;
    header.addEventListener("mousedown", () => {
      headerSawMouseDown = true;
    });
    header.addEventListener("pointerdown", () => {
      headerSawPointerDown = true;
    });

    closeBtn.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    pinBtn.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));

    expect(headerSawMouseDown).toBe(false);
    expect(headerSawPointerDown).toBe(false);

    container.dispose();
  });

  it("opens modal and non-modal windows for the same URL without hijacking each other", () => {
    const model = new Model();
    const sheetId = model.getters.getActiveSheetId();
    model.dispatch("UPDATE_CELL", {
      sheetId,
      col: 1,
      row: 7,
      content: "https://nextapps-de.github.io/winbox/",
    });
    model.dispatch("UPDATE_CELL", {
      sheetId,
      col: 2,
      row: 7,
      content: '=WINBOX(B8, "WinBox Docs (Modal)", 760, 520, "modal")',
    });
    model.dispatch("UPDATE_CELL", {
      sheetId,
      col: 2,
      row: 3,
      content: "https://nextapps-de.github.io/winbox/",
    });

    const { container, store, env } = createEnvWithStore(model);
    const linkModal = model.getters.getEvaluatedCell({ sheetId, col: 2, row: 7 }).link!;
    const linkNormal = model.getters.getEvaluatedCell({ sheetId, col: 2, row: 3 }).link!;

    // Open modal first (C8), then non-modal (C4)
    links.openLink(linkModal, env);
    expect(store.windows).toHaveLength(1);
    expect(store.windows[0].modal).toBe(true);
    expect(MockWinBox.instances[0].params.modal).toBe(true);
    expect(MockWinBox.instances[0].width).toBe(760);
    expect(MockWinBox.instances[0].height).toBe(520);

    links.openLink(linkNormal, env);
    expect(store.windows).toHaveLength(2);
    expect(store.windows[1].modal).toBe(false);
    expect(MockWinBox.instances[1].params.modal).toBeFalsy();

    // Clicking C8 again reuses the modal window rather than creating a 3rd window
    links.openLink(linkModal, env);
    expect(store.windows).toHaveLength(2);

    container.dispose();
  });

  it("preserves split-right when opening =WINBOX() via cell icon and works with bundle-style instance.window", () => {
    const BundleStyleWinBox = class extends MockWinBox {
      constructor(titleOrParams?: any, maybeParams?: any) {
        super(titleOrParams, maybeParams);
        (this as any).dom = undefined;
      }
    };
    installWinBoxPlugin({
      winboxConstructor: BundleStyleWinBox as unknown as WinBoxConstructor,
      constrainToSheet: false,
    });

    const model = new Model();
    const sheetId = model.getters.getActiveSheetId();
    model.dispatch("UPDATE_CELL", {
      sheetId,
      col: 2,
      row: 6,
      content: '=WINBOX("https://en.m.wikipedia.org/wiki/VisiCalc", "Split Right", 600, 500, "split-right")',
    });

    const { container, store, env } = createEnvWithStore(model);
    const icon = registries.iconsOnCellRegistry
      .get("winbox_cell_icon")(model.getters, { sheetId, col: 2, row: 6 });

    icon!.onClick!({ sheetId, col: 2, row: 6 }, env);
    expect(store.windows).toHaveLength(1);
    const wb = MockWinBox.instances[0];
    const expectedHalfW = Math.floor((window.innerWidth || 1280) / 2);
    expect(wb.x).toBe(expectedHalfW);
    expect(wb.width).toBe(expectedHalfW);
    // Bundle-style instance.window (with dom=undefined) still gets control isolation
    let headerSawMouseDown = false;
    wb.window.querySelector(".wb-header")!.addEventListener("mousedown", () => {
      headerSawMouseDown = true;
    });
    wb.window.querySelector(".wb-close")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(headerSawMouseDown).toBe(false);

    container.dispose();
  });
});
