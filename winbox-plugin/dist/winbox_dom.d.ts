import { WinBoxConstructor, WinBoxInstance, WinBoxManagedWindow, WinBoxSourceCell, WinBoxWindowOptions } from "./types";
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
export declare function escapeHtml(text: string): string;
/**
 * `winbox.bundle.min.js` renames internal `this.dom` to `this.g` and exposes
 * the root element via `instance.window`. Always prefer `window` with fallback to `dom`.
 */
export declare function getWinBoxDomElement(instance: WinBoxInstance): HTMLElement | undefined;
export declare function isolateHeaderControls(instance: WinBoxInstance): void;
export declare function setControlTitle(instance: WinBoxInstance, className: string, title: string): void;
export declare function attachWinBoxControls(instance: WinBoxInstance, managed: WinBoxManagedWindow, callbacks: CustomControlCallbacks): void;
export declare function openWinBoxLauncherDialog(params: LauncherDialogParams): void;
