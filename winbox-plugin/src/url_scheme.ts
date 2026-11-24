import { WinBoxSplitMode, WinBoxWindowOptions } from "./types";

export const WINBOX_SCHEME_PREFIX = "winbox://open";

export interface BuildWinBoxUrlPayload {
  url?: string;
  html?: string;
  title?: string;
  width?: number | string;
  height?: number | string;
  options?: string;
}

function encodeParamValue(value: string): string {
  return encodeURIComponent(value).replace(/\(/g, "%28").replace(/\)/g, "%29");
}

export function sanitizeLinkLabel(label: string): string {
  return label
    .replace(/[\r\n]+/g, " ")
    .replace(/\[/g, "(")
    .replace(/\]/g, ")")
    .trim();
}

export function withHttps(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) {
    return trimmed;
  }
  return !/^https?:\/\//i.test(trimmed) ? `https://${trimmed}` : trimmed;
}

export function isWinBoxUrl(url: string): boolean {
  return typeof url === "string" && url.startsWith("winbox://");
}

export function isHttpUrl(url: string): boolean {
  return typeof url === "string" && /^https?:\/\//i.test(url.trim());
}

export function buildWinBoxUrl(payload: BuildWinBoxUrlPayload): string {
  const pairs: string[] = [];
  if (payload.url !== undefined && payload.url !== "") {
    pairs.push(`url=${encodeParamValue(payload.url)}`);
  }
  if (payload.html !== undefined && payload.html !== "") {
    pairs.push(`html=${encodeParamValue(payload.html)}`);
  }
  if (payload.title !== undefined && payload.title !== "") {
    pairs.push(`title=${encodeParamValue(payload.title)}`);
  }
  if (payload.width !== undefined && payload.width !== "") {
    pairs.push(`w=${encodeParamValue(String(payload.width))}`);
  }
  if (payload.height !== undefined && payload.height !== "") {
    pairs.push(`h=${encodeParamValue(String(payload.height))}`);
  }
  if (payload.options !== undefined && payload.options !== "") {
    pairs.push(`opts=${encodeParamValue(payload.options)}`);
  }
  return pairs.length > 0 ? `${WINBOX_SCHEME_PREFIX}?${pairs.join("&")}` : WINBOX_SCHEME_PREFIX;
}

function parseDimension(raw: string | null): number | string | undefined {
  if (!raw) {
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return undefined;
  }
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }
  return trimmed;
}

const VALID_SPLITS: ReadonlySet<string> = new Set<WinBoxSplitMode>([
  "right",
  "left",
  "top",
  "bottom",
]);

export function applyOptionFlags(target: WinBoxWindowOptions, rawOptions?: string): void {
  if (!rawOptions) {
    return;
  }
  const tokens = rawOptions
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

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
        target.split = side as WinBoxSplitMode;
      }
    } else if (lower.startsWith("bg=")) {
      const bg = token.slice(3).trim();
      if (bg) {
        target.background = bg;
      }
    }
  }
}

export function parseWinBoxUrl(rawUrl: string): WinBoxWindowOptions {
  const result: WinBoxWindowOptions = {};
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
  if (width !== undefined) {
    result.width = width;
  }
  const height = parseDimension(params.get("h"));
  if (height !== undefined) {
    result.height = height;
  }
  const opts = params.get("opts");
  if (opts) {
    applyOptionFlags(result, opts);
  }

  return result;
}

export function formatWinBoxUrlRepresentation(rawUrl: string): string {
  const parsed = parseWinBoxUrl(rawUrl);
  const sizeSuffix =
    parsed.width !== undefined && parsed.height !== undefined
      ? ` (${parsed.width}×${parsed.height})`
      : "";
  if (parsed.url) {
    return `🪟 ${parsed.url}${sizeSuffix}`;
  }
  if (parsed.html) {
    const label = parsed.title || "HTML App";
    return `🪟 ${label}${sizeSuffix}`;
  }
  return `🪟 ${parsed.title || "WinBox Window"}${sizeSuffix}`;
}
