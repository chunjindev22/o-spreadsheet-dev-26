import { WinBoxSplitMode, WinBoxWindowOptions } from "./types";

export interface WorkspaceBounds {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function resolveDimension(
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

export function getWorkspaceBounds(constrainToSheet: boolean): WorkspaceBounds {
  const viewportW =
    typeof window !== "undefined" && window.innerWidth > 0 ? window.innerWidth : 1280;
  const viewportH =
    typeof window !== "undefined" && window.innerHeight > 0 ? window.innerHeight : 720;

  const fallback: WorkspaceBounds = {
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: viewportW,
    height: viewportH,
  };

  if (!constrainToSheet || typeof document === "undefined") {
    return fallback;
  }

  const rootEl = document.querySelector(".o-spreadsheet") as HTMLElement | null;
  if (!rootEl) {
    return fallback;
  }

  const rootRect = rootEl.getBoundingClientRect();
  if (!rootRect.width || !rootRect.height) {
    return fallback;
  }

  const topBarRect = rootEl.querySelector(".o-spreadsheet-topbar-wrapper")?.getBoundingClientRect();
  const bottomBarRect = rootEl
    .querySelector(".o-spreadsheet-bottombar-wrapper")
    ?.getBoundingClientRect();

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

export function computeSplitRect(split: WinBoxSplitMode, bounds: WorkspaceBounds): WindowRect {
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

export function computeInitialWindowRect(
  options: WinBoxWindowOptions,
  bounds: WorkspaceBounds,
  defaultWidth: number | string,
  defaultHeight: number | string,
  cascadeStep: number
): { rect: WindowRect; usedCascade: boolean } {
  if (options.split) {
    return {
      rect: computeSplitRect(options.split, bounds),
      usedCascade: false,
    };
  }

  const defaultW = resolveDimension(defaultWidth, bounds.width, 820);
  const defaultH = resolveDimension(defaultHeight, bounds.height, 540);
  const width = resolveDimension(options.width, bounds.width, defaultW);
  const height = resolveDimension(options.height, bounds.height, defaultH);

  if (options.modal) {
    return {
      rect: {
        x: Math.max(bounds.left, bounds.left + Math.round((bounds.width - width) / 2)),
        y: Math.max(bounds.top, bounds.top + Math.round((bounds.height - height) / 2)),
        width,
        height,
      },
      usedCascade: false,
    };
  }

  const step = cascadeStep % 6;
  const offsetX = 24 + step * 28;
  const offsetY = 20 + step * 28;
  const maxLeft = Math.max(bounds.left, bounds.left + bounds.width - width);
  const maxTop = Math.max(bounds.top, bounds.top + bounds.height - height);

  return {
    rect: {
      x:
        options.x !== undefined
          ? resolveDimension(options.x, bounds.width, bounds.left + offsetX)
          : Math.min(bounds.left + offsetX, maxLeft),
      y:
        options.y !== undefined
          ? resolveDimension(options.y, bounds.height, bounds.top + offsetY)
          : Math.min(bounds.top + offsetY, maxTop),
      width,
      height,
    },
    usedCascade: true,
  };
}

export function computeTileRects(count: number, bounds: WorkspaceBounds): WindowRect[] {
  if (count <= 0) {
    return [];
  }
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const cellW = Math.max(160, Math.floor(bounds.width / cols));
  const cellH = Math.max(140, Math.floor(bounds.height / rows));

  const rects: WindowRect[] = [];
  for (let idx = 0; idx < count; idx++) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    rects.push({
      x: bounds.left + col * cellW,
      y: bounds.top + row * cellH,
      width: col === cols - 1 ? bounds.width - col * cellW : cellW,
      height: row === rows - 1 ? bounds.height - row * cellH : cellH,
    });
  }
  return rects;
}

export function computeCascadeRects(
  count: number,
  bounds: WorkspaceBounds,
  defaultWidth: number | string,
  defaultHeight: number | string
): WindowRect[] {
  if (count <= 0) {
    return [];
  }
  const width = resolveDimension(defaultWidth, bounds.width, 820);
  const height = resolveDimension(defaultHeight, bounds.height, 540);
  const maxLeft = Math.max(bounds.left, bounds.left + bounds.width - width);
  const maxTop = Math.max(bounds.top, bounds.top + bounds.height - height);

  const rects: WindowRect[] = [];
  for (let idx = 0; idx < count; idx++) {
    const step = idx % 6;
    rects.push({
      x: Math.min(bounds.left + 24 + step * 28, maxLeft),
      y: Math.min(bounds.top + 20 + step * 28, maxTop),
      width,
      height,
    });
  }
  return rects;
}
