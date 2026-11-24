"use strict";
var o_spreadsheet_winbox = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // global-external:@odoo/owl
  var require_owl = __commonJS({
    "global-external:@odoo/owl"(exports, module) {
      module.exports = globalThis.owl;
    }
  });

  // global-external:@odoo/o-spreadsheet
  var require_o_spreadsheet = __commonJS({
    "global-external:@odoo/o-spreadsheet"(exports, module) {
      module.exports = globalThis.o_spreadsheet;
    }
  });

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    WINBOX_FUNCTION: () => WINBOX_FUNCTION,
    WINBOX_HTML_FUNCTION: () => WINBOX_HTML_FUNCTION,
    WINBOX_SCHEME_PREFIX: () => WINBOX_SCHEME_PREFIX,
    WinBoxStore: () => WinBoxStore,
    WinBoxTopbarBadge: () => WinBoxTopbarBadge,
    WinBoxUIPlugin: () => WinBoxUIPlugin,
    applyOptionFlags: () => applyOptionFlags,
    buildWinBoxUrl: () => buildWinBoxUrl,
    cancelSpreadsheetPointerDrag: () => cancelSpreadsheetPointerDrag,
    configureWinBoxPlugin: () => configureWinBoxPlugin,
    formatWinBoxUrlRepresentation: () => formatWinBoxUrlRepresentation,
    getWinBoxPluginConfig: () => getWinBoxPluginConfig,
    installPointerGuard: () => installPointerGuard,
    installWinBoxPlugin: () => installWinBoxPlugin,
    isHttpUrl: () => isHttpUrl,
    isWinBoxUrl: () => isWinBoxUrl,
    parseWinBoxUrl: () => parseWinBoxUrl,
    resolveWinBoxConstructor: () => resolveWinBoxConstructor,
    runAfterPointerRelease: () => runAfterPointerRelease,
    sanitizeLinkLabel: () => sanitizeLinkLabel,
    setWinBoxConstructor: () => setWinBoxConstructor,
    uninstallPointerGuard: () => uninstallPointerGuard,
    uninstallWinBoxPlugin: () => uninstallWinBoxPlugin,
    withHttps: () => withHttps
  });

  // src/components/topbar_badge.ts
  var import_owl2 = __toESM(require_owl(), 1);
  var import_o_spreadsheet2 = __toESM(require_o_spreadsheet(), 1);

  // src/winbox_store.ts
  var import_owl = __toESM(require_owl(), 1);
  var import_o_spreadsheet = __toESM(require_o_spreadsheet(), 1);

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

  // node_modules/winbox/src/js/template.js
  var template = document.createElement("div");
  template.innerHTML = //'<div class=winbox>' +
  "<div class=wb-header><div class=wb-control><span class=wb-min></span><span class=wb-max></span><span class=wb-full></span><span class=wb-close></span></div><div class=wb-drag><div class=wb-icon></div><div class=wb-title></div></div></div><div class=wb-body></div><div class=wb-n></div><div class=wb-s></div><div class=wb-w></div><div class=wb-e></div><div class=wb-nw></div><div class=wb-ne></div><div class=wb-se></div><div class=wb-sw></div>";
  function template_default(tpl) {
    return (tpl || template).cloneNode(true);
  }

  // node_modules/winbox/src/js/helper.js
  function addListener(node, event, fn, opt) {
    node && node.addEventListener(event, fn, opt || false);
  }
  function removeListener(node, event, fn, opt) {
    node && node.removeEventListener(event, fn, opt || false);
  }
  function preventEvent(event, prevent) {
    event.stopPropagation();
    prevent && /*event.cancelable &&*/
    event.preventDefault();
  }
  function getByClass(root, name) {
    return root.getElementsByClassName(name)[0];
  }
  function addClass(node, classname) {
    node.classList.add(classname);
  }
  function hasClass(node, classname) {
    return node.classList.contains(classname);
  }
  function removeClass(node, classname) {
    node.classList.remove(classname);
  }
  function setStyle(node, style, value) {
    value = "" + value;
    if (node["_s_" + style] !== value) {
      node.style.setProperty(style, value);
      node["_s_" + style] = value;
    }
  }
  function setText(node, value) {
    const textnode = node.firstChild;
    textnode ? textnode.nodeValue = value : node.textContent = value;
  }

  // node_modules/winbox/src/js/winbox.js
  var use_raf = false;
  var stack_min = [];
  var stack_win = [];
  var eventOptions = { "capture": true, "passive": false };
  var eventOptionsPassive = { "capture": true, "passive": true };
  var body;
  var id_counter = 0;
  var index_counter = 10;
  var is_fullscreen;
  var prefix_request;
  var prefix_exit;
  var root_w;
  var root_h;
  var window_clicked;
  function WinBox(params, _title) {
    if (!(this instanceof WinBox)) {
      return new WinBox(params);
    }
    body || setup();
    let id, index, root, tpl, title, icon, mount, html, url, width, height, minwidth, minheight, maxwidth, maxheight, autosize, overflow, x, y, top, left, bottom, right, min, max, hidden, modal, background, border, header, classname, oncreate, onclose, onfocus, onblur, onmove, onresize, onfullscreen, onmaximize, onminimize, onrestore, onhide, onshow, onload;
    if (params) {
      if (_title) {
        title = params;
        params = _title;
      }
      if (typeof params === "string") {
        title = params;
      } else {
        id = params["id"];
        index = params["index"];
        root = params["root"];
        tpl = params["template"];
        title = title || params["title"];
        icon = params["icon"];
        mount = params["mount"];
        html = params["html"];
        url = params["url"];
        width = params["width"];
        height = params["height"];
        minwidth = params["minwidth"];
        minheight = params["minheight"];
        maxwidth = params["maxwidth"];
        maxheight = params["maxheight"];
        autosize = params["autosize"];
        overflow = params["overflow"];
        min = params["min"];
        max = params["max"];
        hidden = params["hidden"];
        modal = params["modal"];
        x = params["x"] || (modal ? "center" : 0);
        y = params["y"] || (modal ? "center" : 0);
        top = params["top"];
        left = params["left"];
        bottom = params["bottom"];
        right = params["right"];
        background = params["background"];
        border = params["border"];
        header = params["header"];
        classname = params["class"];
        oncreate = params["oncreate"];
        onclose = params["onclose"];
        onfocus = params["onfocus"];
        onblur = params["onblur"];
        onmove = params["onmove"];
        onresize = params["onresize"];
        onfullscreen = params["onfullscreen"];
        onmaximize = params["onmaximize"];
        onminimize = params["onminimize"];
        onrestore = params["onrestore"];
        onhide = params["onhide"];
        onshow = params["onshow"];
        onload = params["onload"];
      }
    }
    this.dom = template_default(tpl);
    this.dom.id = this.id = id || "winbox-" + ++id_counter;
    this.dom.className = "winbox" + (classname ? " " + (typeof classname === "string" ? classname : classname.join(" ")) : "") + (modal ? " modal" : "");
    this.dom["winbox"] = this;
    this.window = this.dom;
    this.body = getByClass(this.dom, "wb-body");
    this.header = header || 35;
    stack_win.push(this);
    if (background) {
      this.setBackground(background);
    }
    if (border) {
      setStyle(this.body, "margin", border + (isNaN(border) ? "" : "px"));
    } else {
      border = 0;
    }
    if (header) {
      const node = getByClass(this.dom, "wb-header");
      setStyle(node, "height", header + "px");
      setStyle(node, "line-height", header + "px");
      setStyle(this.body, "top", header + "px");
    }
    if (title) {
      this.setTitle(title);
    }
    if (icon) {
      this.setIcon(icon);
    }
    if (mount) {
      this.mount(mount);
    } else if (html) {
      this.body.innerHTML = html;
    } else if (url) {
      this.setUrl(url, onload);
    }
    top = top ? parse(top, root_h) : 0;
    bottom = bottom ? parse(bottom, root_h) : 0;
    left = left ? parse(left, root_w) : 0;
    right = right ? parse(right, root_w) : 0;
    const viewport_w = root_w - left - right;
    const viewport_h = root_h - top - bottom;
    maxwidth = maxwidth ? parse(maxwidth, viewport_w) : viewport_w;
    maxheight = maxheight ? parse(maxheight, viewport_h) : viewport_h;
    minwidth = minwidth ? parse(minwidth, maxwidth) : 150;
    minheight = minheight ? parse(minheight, maxheight) : this.header;
    if (autosize) {
      (root || body).appendChild(this.body);
      width = Math.max(Math.min(this.body.clientWidth + border * 2 + 1, maxwidth), minwidth);
      height = Math.max(Math.min(this.body.clientHeight + this.header + border + 1, maxheight), minheight);
      this.dom.appendChild(this.body);
    } else {
      width = width ? parse(width, maxwidth) : Math.max(maxwidth / 2, minwidth) | 0;
      height = height ? parse(height, maxheight) : Math.max(maxheight / 2, minheight) | 0;
    }
    x = x ? parse(x, viewport_w, width) : left;
    y = y ? parse(y, viewport_h, height) : top;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.minwidth = minwidth;
    this.minheight = minheight;
    this.maxwidth = maxwidth;
    this.maxheight = maxheight;
    this.top = top;
    this.right = right;
    this.bottom = bottom;
    this.left = left;
    this.index = index;
    this.overflow = overflow;
    this.min = false;
    this.max = false;
    this.full = false;
    this.hidden = false;
    this.focused = false;
    this.onclose = onclose;
    this.onfocus = onfocus;
    this.onblur = onblur;
    this.onmove = onmove;
    this.onresize = onresize;
    this.onfullscreen = onfullscreen;
    this.onmaximize = onmaximize;
    this.onminimize = onminimize;
    this.onrestore = onrestore;
    this.onhide = onhide;
    this.onshow = onshow;
    if (hidden) {
      this.hide();
    } else {
      this.focus();
    }
    if (index || index === 0) {
      this.index = index;
      setStyle(this.dom, "z-index", index);
      if (index > index_counter) index_counter = index;
    }
    if (max) {
      this.maximize();
    } else if (min) {
      this.minimize();
    } else {
      this.resize().move();
    }
    register(this);
    (root || body).appendChild(this.dom);
    oncreate && oncreate.call(this, params);
  }
  WinBox["new"] = function(params) {
    return new WinBox(params);
  };
  WinBox["stack"] = function() {
    return stack_win;
  };
  var winbox_default = WinBox;
  function parse(num, base, center) {
    if (typeof num === "string") {
      if (num === "center") {
        num = (base - center) / 2 + 0.5 | 0;
      } else if (num === "right" || num === "bottom") {
        num = base - center;
      } else {
        const value = parseFloat(num);
        const unit = "" + value !== num && num.substring(("" + value).length);
        if (unit === "%") {
          num = base / 100 * value + 0.5 | 0;
        } else {
          num = value;
        }
      }
    }
    return num;
  }
  function setup() {
    body = document.body;
    body[prefix_request = "requestFullscreen"] || body[prefix_request = "msRequestFullscreen"] || body[prefix_request = "webkitRequestFullscreen"] || body[prefix_request = "mozRequestFullscreen"] || (prefix_request = "");
    prefix_exit = prefix_request && prefix_request.replace("request", "exit").replace("mozRequest", "mozCancel").replace("Request", "Exit");
    addListener(window, "resize", function() {
      init();
      update_min_stack();
    });
    addListener(body, "mousedown", function(event) {
      window_clicked = false;
    }, true);
    addListener(body, "mousedown", function(event) {
      if (!window_clicked) {
        const stack_length = stack_win.length;
        if (stack_length) {
          for (let i = stack_length - 1; i >= 0; i--) {
            const last_focus = stack_win[i];
            if (last_focus.focused) {
              last_focus.blur();
              break;
            }
          }
        }
      }
    });
    init();
  }
  function register(self) {
    addWindowListener(self, "drag");
    addWindowListener(self, "n");
    addWindowListener(self, "s");
    addWindowListener(self, "w");
    addWindowListener(self, "e");
    addWindowListener(self, "nw");
    addWindowListener(self, "ne");
    addWindowListener(self, "se");
    addWindowListener(self, "sw");
    addListener(getByClass(self.dom, "wb-min"), "click", function(event) {
      preventEvent(event);
      self.min ? self.restore().focus() : self.minimize();
    });
    addListener(getByClass(self.dom, "wb-max"), "click", function(event) {
      preventEvent(event);
      self.max ? self.restore().focus() : self.maximize().focus();
    });
    if (prefix_request) {
      addListener(getByClass(self.dom, "wb-full"), "click", function(event) {
        preventEvent(event);
        self.fullscreen().focus();
      });
    } else {
      self.addClass("no-full");
    }
    addListener(getByClass(self.dom, "wb-close"), "click", function(event) {
      preventEvent(event);
      self.close() || (self = null);
    });
    addListener(self.dom, "mousedown", function(event) {
      window_clicked = true;
    }, true);
    addListener(self.body, "mousedown", function(event) {
      self.focus();
    }, true);
  }
  function remove_min_stack(self) {
    stack_min.splice(stack_min.indexOf(self), 1);
    update_min_stack();
    self.removeClass("min");
    self.min = false;
    self.dom.title = "";
  }
  function update_min_stack() {
    const length = stack_min.length;
    const splitscreen_index = {};
    const splitscreen_length = {};
    for (let i = 0, self, key; i < length; i++) {
      self = stack_min[i];
      key = self.left + ":" + self.top;
      if (splitscreen_length[key]) {
        splitscreen_length[key]++;
      } else {
        splitscreen_index[key] = 0;
        splitscreen_length[key] = 1;
      }
    }
    for (let i = 0, self, key, width; i < length; i++) {
      self = stack_min[i];
      key = self.left + ":" + self.top;
      width = Math.min((root_w - self.left - self.right) / splitscreen_length[key], 250);
      self.resize(width + 1 | 0, self.header, true).move(self.left + splitscreen_index[key] * width | 0, root_h - self.bottom - self.header, true);
      splitscreen_index[key]++;
    }
  }
  function addWindowListener(self, dir) {
    const node = getByClass(self.dom, "wb-" + dir);
    if (!node) return;
    let touch, x, y;
    let raf_timer, raf_move, raf_resize;
    let dblclick_timer = 0;
    addListener(node, "mousedown", mousedown, eventOptions);
    addListener(node, "touchstart", mousedown, eventOptions);
    function loop() {
      raf_timer = requestAnimationFrame(loop);
      if (raf_resize) {
        self.resize();
        raf_resize = false;
      }
      if (raf_move) {
        self.move();
        raf_move = false;
      }
    }
    function mousedown(event) {
      preventEvent(event, true);
      self.focus();
      if (dir === "drag") {
        if (self.min) {
          self.restore();
          return;
        }
        if (!self.hasClass("no-max")) {
          const now = Date.now();
          const diff = now - dblclick_timer;
          dblclick_timer = now;
          if (diff < 300) {
            self.max ? self.restore() : self.maximize();
            return;
          }
        }
      }
      if (
        /*!self.max &&*/
        !self.min
      ) {
        addClass(body, "wb-lock");
        use_raf && loop();
        if ((touch = event.touches) && (touch = touch[0])) {
          event = touch;
          addListener(window, "touchmove", handler_mousemove, eventOptionsPassive);
          addListener(window, "touchend", handler_mouseup, eventOptionsPassive);
        } else {
          addListener(window, "mousemove", handler_mousemove, eventOptionsPassive);
          addListener(window, "mouseup", handler_mouseup, eventOptionsPassive);
        }
        x = event.pageX;
        y = event.pageY;
      }
    }
    function handler_mousemove(event) {
      preventEvent(event);
      if (touch) {
        event = event.touches[0];
      }
      const pageX = event.pageX;
      const pageY = event.pageY;
      const offsetX = pageX - x;
      const offsetY = pageY - y;
      const old_w = self.width;
      const old_h = self.height;
      const old_x = self.x;
      const old_y = self.y;
      let resize_w, resize_h, move_x, move_y;
      if (dir === "drag") {
        if (self.hasClass("no-move")) return;
        self.x += offsetX;
        self.y += offsetY;
        move_x = move_y = 1;
      } else {
        if (dir === "e" || dir === "se" || dir === "ne") {
          self.width += offsetX;
          resize_w = 1;
        } else if (dir === "w" || dir === "sw" || dir === "nw") {
          self.x += offsetX;
          self.width -= offsetX;
          resize_w = 1;
          move_x = 1;
        }
        if (dir === "s" || dir === "se" || dir === "sw") {
          self.height += offsetY;
          resize_h = 1;
        } else if (dir === "n" || dir === "ne" || dir === "nw") {
          self.y += offsetY;
          self.height -= offsetY;
          resize_h = 1;
          move_y = 1;
        }
      }
      if (resize_w) {
        self.width = Math.max(Math.min(self.width, self.maxwidth, root_w - self.x - self.right), self.minwidth);
        resize_w = self.width !== old_w;
      }
      if (resize_h) {
        self.height = Math.max(Math.min(self.height, self.maxheight, root_h - self.y - self.bottom), self.minheight);
        resize_h = self.height !== old_h;
      }
      if (resize_w || resize_h) {
        use_raf ? raf_resize = true : self.resize();
      }
      if (move_x) {
        if (self.max) {
          self.x = (pageX < root_w / 3 ? self.left : pageX > root_w / 3 * 2 ? root_w - self.width - self.right : root_w / 2 - self.width / 2) + offsetX;
        }
        self.x = Math.max(Math.min(self.x, self.overflow ? root_w - 30 : root_w - self.width - self.right), self.overflow ? 30 - self.width : self.left);
        move_x = self.x !== old_x;
      }
      if (move_y) {
        if (self.max) {
          self.y = self.top + offsetY;
        }
        self.y = Math.max(Math.min(self.y, self.overflow ? root_h - self.header : root_h - self.height - self.bottom), self.top);
        move_y = self.y !== old_y;
      }
      if (move_x || move_y) {
        if (self.max) {
          self.restore();
        }
        use_raf ? raf_move = true : self.move();
      }
      if (resize_w || move_x) {
        x = pageX;
      }
      if (resize_h || move_y) {
        y = pageY;
      }
    }
    function handler_mouseup(event) {
      preventEvent(event);
      removeClass(body, "wb-lock");
      use_raf && cancelAnimationFrame(raf_timer);
      if (touch) {
        removeListener(window, "touchmove", handler_mousemove, eventOptionsPassive);
        removeListener(window, "touchend", handler_mouseup, eventOptionsPassive);
      } else {
        removeListener(window, "mousemove", handler_mousemove, eventOptionsPassive);
        removeListener(window, "mouseup", handler_mouseup, eventOptionsPassive);
      }
    }
  }
  function init() {
    const doc = document.documentElement;
    root_w = doc.clientWidth;
    root_h = doc.clientHeight;
  }
  WinBox.prototype.mount = function(src) {
    this.unmount();
    src._backstore || (src._backstore = src.parentNode);
    this.body.textContent = "";
    this.body.appendChild(src);
    return this;
  };
  WinBox.prototype.unmount = function(dest) {
    const node = this.body.firstChild;
    if (node) {
      const root = dest || node._backstore;
      root && root.appendChild(node);
      node._backstore = dest;
    }
    return this;
  };
  WinBox.prototype.setTitle = function(title) {
    const node = getByClass(this.dom, "wb-title");
    setText(node, this.title = title);
    return this;
  };
  WinBox.prototype.setIcon = function(src) {
    const img = getByClass(this.dom, "wb-icon");
    setStyle(img, "background-image", "url(" + src + ")");
    setStyle(img, "display", "inline-block");
    return this;
  };
  WinBox.prototype.setBackground = function(background) {
    setStyle(this.dom, "background", background);
    return this;
  };
  WinBox.prototype.setUrl = function(url, onload) {
    const node = this.body.firstChild;
    if (node && node.tagName.toLowerCase() === "iframe") {
      node.src = url;
    } else {
      this.body.innerHTML = '<iframe src="' + url + '"></iframe>';
      onload && (this.body.firstChild.onload = onload);
    }
    return this;
  };
  WinBox.prototype.focus = function(state) {
    if (state === false) {
      return this.blur();
    }
    if (!this.focused) {
      const stack_length = stack_win.length;
      if (stack_length > 1) {
        for (let i = 1; i <= stack_length; i++) {
          const last_focus = stack_win[stack_length - i];
          if (last_focus.focused) {
            last_focus.blur();
            stack_win.push(stack_win.splice(stack_win.indexOf(this), 1)[0]);
            break;
          }
        }
      }
      setStyle(this.dom, "z-index", ++index_counter);
      this.index = index_counter;
      this.addClass("focus");
      this.focused = true;
      this.onfocus && this.onfocus();
    }
    return this;
  };
  WinBox.prototype.blur = function(state) {
    if (state === false) {
      return this.focus();
    }
    if (this.focused) {
      this.removeClass("focus");
      this.focused = false;
      this.onblur && this.onblur();
    }
    return this;
  };
  WinBox.prototype.hide = function(state) {
    if (state === false) {
      return this.show();
    }
    if (!this.hidden) {
      this.onhide && this.onhide();
      this.hidden = true;
      return this.addClass("hide");
    }
  };
  WinBox.prototype.show = function(state) {
    if (state === false) {
      return this.hide();
    }
    if (this.hidden) {
      this.onshow && this.onshow();
      this.hidden = false;
      return this.removeClass("hide");
    }
  };
  WinBox.prototype.minimize = function(state) {
    if (state === false) {
      return this.restore();
    }
    if (is_fullscreen) {
      cancel_fullscreen();
    }
    if (this.max) {
      this.removeClass("max");
      this.max = false;
    }
    if (!this.min) {
      stack_min.push(this);
      update_min_stack();
      this.dom.title = this.title;
      this.addClass("min");
      this.min = true;
      if (this.focused) {
        this.blur();
        focus_next();
      }
      this.onminimize && this.onminimize();
    }
    return this;
  };
  function focus_next() {
    const stack_length = stack_win.length;
    if (stack_length) {
      for (let i = stack_length - 1; i >= 0; i--) {
        const last_focus = stack_win[i];
        if (!last_focus.min) {
          last_focus.focus();
          break;
        }
      }
    }
  }
  WinBox.prototype.restore = function() {
    if (is_fullscreen) {
      cancel_fullscreen();
    }
    if (this.min) {
      remove_min_stack(this);
      this.resize().move();
      this.onrestore && this.onrestore();
    }
    if (this.max) {
      this.max = false;
      this.removeClass("max").resize().move();
      this.onrestore && this.onrestore();
    }
    return this;
  };
  WinBox.prototype.maximize = function(state) {
    if (state === false) {
      return this.restore();
    }
    if (is_fullscreen) {
      cancel_fullscreen();
    }
    if (this.min) {
      remove_min_stack(this);
    }
    if (!this.max) {
      this.addClass("max").resize(
        root_w - this.left - this.right,
        root_h - this.top - this.bottom,
        true
      ).move(
        this.left,
        this.top,
        true
      );
      this.max = true;
      this.onmaximize && this.onmaximize();
    }
    return this;
  };
  WinBox.prototype.fullscreen = function(state) {
    if (this.min) {
      remove_min_stack(this);
      this.resize().move();
    }
    if (!is_fullscreen || !cancel_fullscreen()) {
      this.body[prefix_request]();
      is_fullscreen = this;
      this.full = true;
      this.onfullscreen && this.onfullscreen();
    } else if (state === false) {
      return this.restore();
    }
    return this;
  };
  function has_fullscreen() {
    return document["fullscreen"] || document["fullscreenElement"] || document["webkitFullscreenElement"] || document["mozFullScreenElement"];
  }
  function cancel_fullscreen() {
    is_fullscreen.full = false;
    if (has_fullscreen()) {
      document[prefix_exit]();
      return true;
    }
  }
  WinBox.prototype.close = function(force) {
    if (this.onclose && this.onclose(force)) {
      return true;
    }
    if (this.min) {
      remove_min_stack(this);
    }
    stack_win.splice(stack_win.indexOf(this), 1);
    this.unmount();
    this.dom.remove();
    this.dom.textContent = "";
    this.dom["winbox"] = null;
    this.body = null;
    this.dom = null;
    this.focused && focus_next();
  };
  WinBox.prototype.move = function(x, y, _skip_update) {
    if (!x && x !== 0) {
      x = this.x;
      y = this.y;
    } else if (!_skip_update) {
      this.x = x ? x = parse(x, root_w - this.left - this.right, this.width) : 0;
      this.y = y ? y = parse(y, root_h - this.top - this.bottom, this.height) : 0;
    }
    setStyle(this.dom, "left", x + "px");
    setStyle(this.dom, "top", y + "px");
    this.onmove && this.onmove(x, y);
    return this;
  };
  WinBox.prototype.resize = function(w, h, _skip_update) {
    if (!w && w !== 0) {
      w = this.width;
      h = this.height;
    } else if (!_skip_update) {
      this.width = w ? w = parse(
        w,
        this.maxwidth
        /*- this.left - this.right*/
      ) : 0;
      this.height = h ? h = parse(
        h,
        this.maxheight
        /*- this.top - this.bottom*/
      ) : 0;
      w = Math.max(w, this.minwidth);
      h = Math.max(h, this.minheight);
    }
    setStyle(this.dom, "width", w + "px");
    setStyle(this.dom, "height", h + "px");
    this.onresize && this.onresize(w, h);
    return this;
  };
  WinBox.prototype.addControl = function(control) {
    const classname = control["class"];
    const image = control.image;
    const click = control.click;
    const index = control.index;
    const node = document.createElement("span");
    const icons = getByClass(this.dom, "wb-control");
    const self = this;
    if (classname) node.className = classname;
    if (image) setStyle(node, "background-image", "url(" + image + ")");
    if (click) node.onclick = function(event) {
      click.call(this, event, self);
    };
    icons.insertBefore(node, icons.childNodes[index || 0]);
    return this;
  };
  WinBox.prototype.removeControl = function(control) {
    control = getByClass(this.dom, control);
    control && control.remove();
    return this;
  };
  WinBox.prototype.addClass = function(classname) {
    addClass(this.dom, classname);
    return this;
  };
  WinBox.prototype.removeClass = function(classname) {
    removeClass(this.dom, classname);
    return this;
  };
  WinBox.prototype.hasClass = function(classname) {
    return hasClass(this.dom, classname);
  };
  WinBox.prototype.toggleClass = function(classname) {
    return this.hasClass(classname) ? this.removeClass(classname) : this.addClass(classname);
  };

  // src/winbox_loader.ts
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
    const candidate = typeof winbox_default === "function" ? winbox_default : winbox_default?.default;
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
  var WinBoxStore = class extends import_o_spreadsheet.stores.SpreadsheetStore {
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
    state = (0, import_owl.proxy)({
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
      const WinBox2 = resolveWinBoxConstructor();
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
      const instance = new WinBox2(constructorOptions);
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
      const WinBox2 = resolveWinBoxConstructor();
      const bounds = this.getWorkspaceBounds();
      const width = Math.min(480, bounds.width);
      const height = Math.min(310, bounds.height);
      const launcher = new WinBox2({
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
  var WinBoxTopbarBadge = class extends import_o_spreadsheet2.compatibility.Component {
    static template = import_owl2.xml`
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
      this.winBoxStore = import_o_spreadsheet2.stores.useStore(WinBoxStore);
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
  var import_o_spreadsheet3 = __toESM(require_o_spreadsheet(), 1);
  function asScalar(argVal) {
    if ((0, import_o_spreadsheet3.isMatrix)(argVal)) {
      return argVal[0]?.[0];
    }
    return argVal;
  }
  function parseOptionalDimension(argVal) {
    const scalar = asScalar(argVal);
    if (!scalar || scalar.value === null || scalar.value === void 0 || scalar.value === "") {
      return void 0;
    }
    const str = import_o_spreadsheet3.helpers.toString(scalar).trim();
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
      import_o_spreadsheet3.helpers.arg("url (string)", "The target URL (or inline HTML prefixed with 'html:' or '<...') to open in WinBox."),
      import_o_spreadsheet3.helpers.arg("link_label (string, optional)", "The display label shown in the cell and window title."),
      import_o_spreadsheet3.helpers.arg("width (string, optional)", "Initial window width in pixels (e.g. 820) or percentage (e.g. '60%')."),
      import_o_spreadsheet3.helpers.arg("height (string, optional)", "Initial window height in pixels (e.g. 540) or percentage (e.g. '70%')."),
      import_o_spreadsheet3.helpers.arg("options (string, optional)", "Space/comma separated flags: modal, max, min, fullscreen, split-right, split-left, split-top, split-bottom, new, bg=#hex.")
    ],
    compute: function(url, linkLabel, width, height, options) {
      const rawTarget = import_o_spreadsheet3.helpers.toString(asScalar(url)).trim();
      const scalarLabel = asScalar(linkLabel);
      const rawLabel = scalarLabel ? import_o_spreadsheet3.helpers.toString(scalarLabel).trim() : "";
      const parsedWidth = parseOptionalDimension(width);
      const parsedHeight = parseOptionalDimension(height);
      const scalarOptions = asScalar(options);
      const rawOptions = scalarOptions ? import_o_spreadsheet3.helpers.toString(scalarOptions).trim() : "";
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
      return { value: import_o_spreadsheet3.links.markdownLink(displayLabel, winboxUrl) };
    },
    isExported: false
  };
  var WINBOX_HTML_FUNCTION = {
    description: "Creates a clickable cell link that renders custom HTML inside a floating WinBox window.",
    args: [
      import_o_spreadsheet3.helpers.arg("html (string)", "HTML markup to render inside the WinBox window body."),
      import_o_spreadsheet3.helpers.arg("title (string, optional)", "Window title and cell display label."),
      import_o_spreadsheet3.helpers.arg("width (string, optional)", "Initial window width in pixels or percentage."),
      import_o_spreadsheet3.helpers.arg("height (string, optional)", "Initial window height in pixels or percentage."),
      import_o_spreadsheet3.helpers.arg("options (string, optional)", "Space/comma separated flags: modal, max, min, fullscreen, split-right, split-left, split-top, split-bottom, new, bg=#hex.")
    ],
    compute: function(html, title, width, height, options) {
      const rawHtml = import_o_spreadsheet3.helpers.toString(asScalar(html));
      const scalarTitle = asScalar(title);
      const rawTitle = scalarTitle ? import_o_spreadsheet3.helpers.toString(scalarTitle).trim() : "";
      const parsedWidth = parseOptionalDimension(width);
      const parsedHeight = parseOptionalDimension(height);
      const scalarOptions = asScalar(options);
      const rawOptions = scalarOptions ? import_o_spreadsheet3.helpers.toString(scalarOptions).trim() : "";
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
      return { value: import_o_spreadsheet3.links.markdownLink(displayLabel, winboxUrl) };
    },
    isExported: false
  };

  // src/menus_and_icons.ts
  var import_o_spreadsheet5 = __toESM(require_o_spreadsheet(), 1);

  // src/winbox_ui_plugin.ts
  var import_o_spreadsheet4 = __toESM(require_o_spreadsheet(), 1);
  var WinBoxUIPlugin = class extends import_o_spreadsheet4.UIPlugin {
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
    import_o_spreadsheet5.registries.featurePluginRegistry.replace(REGISTRY_KEYS.uiPlugin, WinBoxUIPlugin);
    import_o_spreadsheet5.stores.globalStores.replace(REGISTRY_KEYS.store, WinBoxStore);
    import_o_spreadsheet5.registries.functionRegistry.replace(REGISTRY_KEYS.funcWinBox, WINBOX_FUNCTION);
    import_o_spreadsheet5.registries.functionRegistry.replace(REGISTRY_KEYS.funcWinBoxHtml, WINBOX_HTML_FUNCTION);
    import_o_spreadsheet5.registries.urlRegistry.replace(REGISTRY_KEYS.urlWinBox, {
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
    import_o_spreadsheet5.registries.urlRegistry.replace(REGISTRY_KEYS.urlWeb, {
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
    import_o_spreadsheet5.registries.iconsOnCellRegistry.replace(REGISTRY_KEYS.cellIcon, (getters, position) => {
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
    import_o_spreadsheet5.registries.cellMenuRegistry.replace(REGISTRY_KEYS.cellMenuOpen, {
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
    import_o_spreadsheet5.registries.cellMenuRegistry.replace(REGISTRY_KEYS.cellMenuSplit, {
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
    import_o_spreadsheet5.registries.cellMenuRegistry.replace(REGISTRY_KEYS.cellMenuTab, {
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
    import_o_spreadsheet5.registries.topbarMenuRegistry.replace(REGISTRY_KEYS.topbarMenu, {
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
    import_o_spreadsheet5.registries.topbarComponentRegistry.replace(REGISTRY_KEYS.topbarComponent, {
      component: WinBoxTopbarBadge,
      isVisible: (env) => env.getStore(WinBoxStore).windows.length > 0,
      sequence: 5
    });
  }
  function uninstallWinBoxPlugin() {
    uninstallPointerGuard();
    setWinBoxConstructor(void 0);
    import_o_spreadsheet5.registries.featurePluginRegistry.remove(REGISTRY_KEYS.uiPlugin);
    import_o_spreadsheet5.stores.globalStores.remove(REGISTRY_KEYS.store);
    import_o_spreadsheet5.registries.functionRegistry.remove(REGISTRY_KEYS.funcWinBox);
    import_o_spreadsheet5.registries.functionRegistry.remove(REGISTRY_KEYS.funcWinBoxHtml);
    import_o_spreadsheet5.registries.urlRegistry.remove(REGISTRY_KEYS.urlWinBox);
    import_o_spreadsheet5.registries.urlRegistry.remove(REGISTRY_KEYS.urlWeb);
    import_o_spreadsheet5.registries.iconsOnCellRegistry.remove(REGISTRY_KEYS.cellIcon);
    import_o_spreadsheet5.registries.cellMenuRegistry.remove(REGISTRY_KEYS.cellMenuOpen);
    import_o_spreadsheet5.registries.cellMenuRegistry.remove(REGISTRY_KEYS.cellMenuSplit);
    import_o_spreadsheet5.registries.cellMenuRegistry.remove(REGISTRY_KEYS.cellMenuTab);
    import_o_spreadsheet5.registries.topbarMenuRegistry.remove(REGISTRY_KEYS.topbarMenu);
    import_o_spreadsheet5.registries.topbarComponentRegistry.remove(REGISTRY_KEYS.topbarComponent);
  }
  return __toCommonJS(index_exports);
})();
//# sourceMappingURL=winbox-plugin.iife.js.map
