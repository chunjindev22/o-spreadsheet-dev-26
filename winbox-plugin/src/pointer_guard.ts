const SHEET_POINTER_ACTIVE_CLASS = "wb-sheet-pointer-active";
const DRAG_CANCEL_THRESHOLD_PX = 12;

const syntheticEvents = new WeakSet<Event>();

let installed = false;
let isPointerDown = false;
let downX = 0;
let downY = 0;
let pendingReleaseCleanup: (() => void) | undefined;

function getPointerCoords(ev: Event): { clientX: number; clientY: number } {
  const mouse = ev as Partial<MouseEvent>;
  return {
    clientX: typeof mouse.clientX === "number" ? mouse.clientX : 0,
    clientY: typeof mouse.clientY === "number" ? mouse.clientY : 0,
  };
}

function setSheetPointerActive(active: boolean): void {
  if (typeof document === "undefined" || !document.body) {
    return;
  }
  if (active) {
    document.body.classList.add(SHEET_POINTER_ACTIVE_CLASS);
  } else {
    document.body.classList.remove(SHEET_POINTER_ACTIVE_CLASS);
  }
}

function onWindowPointerDown(ev: Event): void {
  if (syntheticEvents.has(ev)) {
    return;
  }
  const mouse = ev as Partial<MouseEvent>;
  if (typeof mouse.button === "number" && mouse.button > 0) {
    return;
  }
  isPointerDown = true;
  const coords = getPointerCoords(ev);
  downX = coords.clientX;
  downY = coords.clientY;

  const target = ev.target as Element | null;
  const insideWinBox = Boolean(target?.closest?.(".winbox"));
  if (!insideWinBox) {
    setSheetPointerActive(true);
  }
}

function onWindowPointerEnd(ev: Event): void {
  if (syntheticEvents.has(ev)) {
    return;
  }
  isPointerDown = false;
  setSheetPointerActive(false);
}

function onWindowBlur(): void {
  isPointerDown = false;
  setSheetPointerActive(false);
  if (pendingReleaseCleanup) {
    pendingReleaseCleanup();
    pendingReleaseCleanup = undefined;
  }
}

export function installPointerGuard(): void {
  if (installed || typeof window === "undefined") {
    return;
  }
  installed = true;
  window.addEventListener("pointerdown", onWindowPointerDown, { capture: true });
  window.addEventListener("pointerup", onWindowPointerEnd, { capture: true });
  window.addEventListener("pointercancel", onWindowPointerEnd, { capture: true });
  window.addEventListener("blur", onWindowBlur);
}

export function uninstallPointerGuard(): void {
  if (!installed || typeof window === "undefined") {
    return;
  }
  installed = false;
  isPointerDown = false;
  setSheetPointerActive(false);
  if (pendingReleaseCleanup) {
    pendingReleaseCleanup();
    pendingReleaseCleanup = undefined;
  }
  window.removeEventListener("pointerdown", onWindowPointerDown, { capture: true });
  window.removeEventListener("pointerup", onWindowPointerEnd, { capture: true });
  window.removeEventListener("pointercancel", onWindowPointerEnd, { capture: true });
  window.removeEventListener("blur", onWindowBlur);
}

/**
 * Terminates o-spreadsheet's active `startDnd` window listeners (`pointermove` / `pointerup`)
 * so opening a WinBox window or iframe during `pointerdown` never leaves the grid stuck
 * in mouse-drag selection mode.
 */
export function cancelSpreadsheetPointerDrag(): void {
  if (typeof window === "undefined") {
    return;
  }
  const EventCtor =
    typeof PointerEvent !== "undefined"
      ? PointerEvent
      : typeof MouseEvent !== "undefined"
      ? MouseEvent
      : undefined;

  if (!EventCtor) {
    return;
  }
  const syntheticUp = new EventCtor("pointerup", {
    bubbles: true,
    cancelable: true,
  });
  syntheticEvents.add(syntheticUp);
  window.dispatchEvent(syntheticUp);
}

/**
 * Cancels spreadsheet drag immediately and defers `fn` until the physical pointer button is
 * released (if a press is currently active), avoiding iframe capture of `pointerup` and
 * aborting if the user actually dragged across cells.
 */
export function runAfterPointerRelease(fn: () => void): void {
  cancelSpreadsheetPointerDrag();

  if (pendingReleaseCleanup) {
    pendingReleaseCleanup();
    pendingReleaseCleanup = undefined;
  }

  if (!isPointerDown || typeof window === "undefined") {
    fn();
    return;
  }

  const cleanup = () => {
    window.removeEventListener("pointerup", handleRelease, { capture: true });
    window.removeEventListener("pointercancel", handleCancel, { capture: true });
    pendingReleaseCleanup = undefined;
  };

  const handleRelease = (ev: Event) => {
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

  const handleCancel = (ev: Event) => {
    if (syntheticEvents.has(ev)) {
      return;
    }
    cleanup();
  };

  pendingReleaseCleanup = cleanup;
  window.addEventListener("pointerup", handleRelease, { capture: true });
  window.addEventListener("pointercancel", handleCancel, { capture: true });
}
