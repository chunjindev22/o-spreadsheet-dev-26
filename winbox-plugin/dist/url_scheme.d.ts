import { WinBoxWindowOptions } from "./types";
export declare const WINBOX_SCHEME_PREFIX = "winbox://open";
export interface BuildWinBoxUrlPayload {
    url?: string;
    html?: string;
    title?: string;
    width?: number | string;
    height?: number | string;
    options?: string;
}
export declare function sanitizeLinkLabel(label: string): string;
export declare function withHttps(url: string): string;
export declare function isWinBoxUrl(url: string): boolean;
export declare function isHttpUrl(url: string): boolean;
export declare function buildWinBoxUrl(payload: BuildWinBoxUrlPayload): string;
export declare function applyOptionFlags(target: WinBoxWindowOptions, rawOptions?: string): void;
export declare function parseWinBoxUrl(rawUrl: string): WinBoxWindowOptions;
export declare function formatWinBoxUrlRepresentation(rawUrl: string): string;
