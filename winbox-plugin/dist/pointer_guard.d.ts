export declare function installPointerGuard(): void;
export declare function uninstallPointerGuard(): void;
/**
 * Terminates o-spreadsheet's active `startDnd` window listeners (`pointermove` / `pointerup`)
 * so opening a WinBox window or iframe during `pointerdown` never leaves the grid stuck
 * in mouse-drag selection mode.
 */
export declare function cancelSpreadsheetPointerDrag(): void;
/**
 * Cancels spreadsheet drag immediately and defers `fn` until the physical pointer button is
 * released (if a press is currently active), avoiding iframe capture of `pointerup` and
 * aborting if the user actually dragged across cells.
 */
export declare function runAfterPointerRelease(fn: () => void): void;
