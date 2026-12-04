import { CellPosition, UIPlugin } from "@odoo/o-spreadsheet";
import { WinBoxWindowOptions } from "./types";
import { isHttpUrl, isWinBoxUrl, parseWinBoxUrl } from "./url_scheme";

export class WinBoxUIPlugin extends UIPlugin {
  static getters = ["isWinBoxPluginInstalled", "getCellWinBoxOptions"] as const;

  isWinBoxPluginInstalled(): boolean {
    return true;
  }

  getCellWinBoxOptions(position: CellPosition): WinBoxWindowOptions | undefined {
    const cell = this.getters.getEvaluatedCell(position);
    const link = cell?.link;
    if (!link) {
      return undefined;
    }
    if (isWinBoxUrl(link.url)) {
      const parsed = parseWinBoxUrl(link.url);
      return {
        ...parsed,
        title: parsed.title || link.label,
        sourceCell: position,
      };
    }
    if (isHttpUrl(link.url)) {
      return {
        url: link.url,
        title: link.label || link.url,
        sourceCell: position,
      };
    }
    return undefined;
  }
}
