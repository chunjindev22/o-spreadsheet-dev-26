import { registries } from "@odoo/o-spreadsheet";
export type SpreadsheetChildEnv = Parameters<NonNullable<Parameters<typeof registries.topbarMenuRegistry.add>[1]["execute"]>>[0];
export type WinBoxSplitMode = "right" | "left" | "top" | "bottom";
export interface WinBoxSourceCell {
    sheetId: string;
    col: number;
    row: number;
}
export interface WinBoxWindowOptions {
    id?: string;
    title?: string;
    url?: string;
    html?: string;
    width?: number | string;
    height?: number | string;
    x?: number | string;
    y?: number | string;
    min?: boolean;
    max?: boolean;
    fullscreen?: boolean;
    modal?: boolean;
    split?: WinBoxSplitMode;
    reuse?: boolean;
    background?: string;
    className?: string;
    sourceCell?: WinBoxSourceCell;
}
export interface WinBoxManagedWindow {
    id: string;
    title: string;
    url?: string;
    isHtml: boolean;
    modal: boolean;
    minimized: boolean;
    maximized: boolean;
    fullscreen: boolean;
    pinned: boolean;
    sourceCell?: WinBoxSourceCell;
    createdAt: number;
}
export interface WinBoxPluginOptions {
    interceptWebLinks?: boolean;
    reuseWindowByUrl?: boolean;
    showCellIcon?: "winbox" | "all" | "none";
    defaultWidth?: number | string;
    defaultHeight?: number | string;
    constrainToSheet?: boolean;
    winboxConstructor?: WinBoxConstructor;
}
export interface WinBoxControlOptions {
    index?: number;
    class: string;
    image?: string;
    click?: (event: MouseEvent, winbox: WinBoxInstance) => void;
}
export interface WinBoxConstructorOptions {
    id?: string;
    title?: string;
    url?: string;
    html?: string;
    mount?: HTMLElement;
    root?: HTMLElement;
    class?: string | string[];
    background?: string;
    border?: number | string;
    width?: number | string;
    height?: number | string;
    minwidth?: number | string;
    minheight?: number | string;
    maxwidth?: number | string;
    maxheight?: number | string;
    x?: number | string;
    y?: number | string;
    top?: number | string;
    right?: number | string;
    bottom?: number | string;
    left?: number | string;
    index?: number;
    modal?: boolean;
    min?: boolean;
    max?: boolean;
    fullscreen?: boolean;
    autosize?: boolean;
    hidden?: boolean;
    oncreate?: (this: WinBoxInstance, options: WinBoxConstructorOptions) => void;
    onshow?: (this: WinBoxInstance) => void;
    onhide?: (this: WinBoxInstance) => void;
    onfocus?: (this: WinBoxInstance) => void;
    onblur?: (this: WinBoxInstance) => void;
    onresize?: (this: WinBoxInstance, width: number, height: number) => void;
    onmove?: (this: WinBoxInstance, x: number, y: number) => void;
    onclose?: (this: WinBoxInstance, force?: boolean) => boolean | void;
    onminimize?: (this: WinBoxInstance, state: boolean) => void;
    onmaximize?: (this: WinBoxInstance, state: boolean) => void;
    onfullscreen?: (this: WinBoxInstance, state: boolean) => void;
    onrestore?: (this: WinBoxInstance) => void;
}
export interface WinBoxInstance {
    id: string;
    dom?: HTMLElement;
    window?: HTMLElement;
    body: HTMLElement;
    min: boolean;
    max: boolean;
    full: boolean;
    hidden: boolean;
    focused: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
    setTitle(title: string): WinBoxInstance;
    setUrl(url: string, onload?: () => void): WinBoxInstance;
    setBackground(background: string): WinBoxInstance;
    mount(src: HTMLElement): WinBoxInstance;
    unmount(dest?: HTMLElement): WinBoxInstance;
    focus(state?: boolean): WinBoxInstance;
    blur(state?: boolean): WinBoxInstance;
    hide(state?: boolean): WinBoxInstance;
    show(state?: boolean): WinBoxInstance;
    minimize(state?: boolean): WinBoxInstance;
    maximize(state?: boolean): WinBoxInstance;
    fullscreen(state?: boolean): WinBoxInstance;
    resize(width?: number | string, height?: number | string, update?: boolean): WinBoxInstance;
    move(x?: number | string, y?: number | string, update?: boolean): WinBoxInstance;
    close(force?: boolean): boolean;
    addClass(classname: string): WinBoxInstance;
    removeClass(classname: string): WinBoxInstance;
    toggleClass(classname: string): WinBoxInstance;
    addControl(control: WinBoxControlOptions): WinBoxInstance;
    removeControl(classname: string): WinBoxInstance;
}
export interface WinBoxConstructor {
    new (title: string, params?: WinBoxConstructorOptions): WinBoxInstance;
    new (params?: WinBoxConstructorOptions): WinBoxInstance;
}
