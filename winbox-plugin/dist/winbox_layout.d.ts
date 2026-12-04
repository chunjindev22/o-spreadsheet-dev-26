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
export declare function resolveDimension(value: number | string | undefined, total: number, fallback: number): number;
export declare function getWorkspaceBounds(constrainToSheet: boolean): WorkspaceBounds;
export declare function computeSplitRect(split: WinBoxSplitMode, bounds: WorkspaceBounds): WindowRect;
export declare function computeInitialWindowRect(options: WinBoxWindowOptions, bounds: WorkspaceBounds, defaultWidth: number | string, defaultHeight: number | string, cascadeStep: number): {
    rect: WindowRect;
    usedCascade: boolean;
};
export declare function computeTileRects(count: number, bounds: WorkspaceBounds): WindowRect[];
export declare function computeCascadeRects(count: number, bounds: WorkspaceBounds, defaultWidth: number | string, defaultHeight: number | string): WindowRect[];
