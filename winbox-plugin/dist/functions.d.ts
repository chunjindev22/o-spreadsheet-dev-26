import { Arg, FunctionResultObject } from "@odoo/o-spreadsheet";
export declare const WINBOX_FUNCTION: {
    description: string;
    args: import("@odoo/o-spreadsheet").ArgDefinition[];
    compute: (this: import("@odoo/o-spreadsheet").EvalContext, url: Arg, linkLabel: Arg, width: Arg, height: Arg, options: Arg) => FunctionResultObject;
    isExported: false;
};
export declare const WINBOX_HTML_FUNCTION: {
    description: string;
    args: import("@odoo/o-spreadsheet").ArgDefinition[];
    compute: (this: import("@odoo/o-spreadsheet").EvalContext, html: Arg, title: Arg, width: Arg, height: Arg, options: Arg) => FunctionResultObject;
    isExported: false;
};
