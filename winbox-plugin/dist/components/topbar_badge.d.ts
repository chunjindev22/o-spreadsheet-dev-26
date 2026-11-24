import { compatibility } from "@odoo/o-spreadsheet";
import { SpreadsheetChildEnv } from "../types";
export declare class WinBoxTopbarBadge extends compatibility.Component<SpreadsheetChildEnv> {
    static template: string;
    private winBoxStore;
    setup(): void;
    onBadgeClick(): void;
    onCloseAll(): void;
}
