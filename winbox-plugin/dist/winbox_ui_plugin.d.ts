import { CellPosition, UIPlugin } from "@odoo/o-spreadsheet";
import { WinBoxWindowOptions } from "./types";
export declare class WinBoxUIPlugin extends UIPlugin {
    static getters: readonly ["isWinBoxPluginInstalled", "getCellWinBoxOptions"];
    isWinBoxPluginInstalled(): boolean;
    getCellWinBoxOptions(position: CellPosition): WinBoxWindowOptions | undefined;
}
