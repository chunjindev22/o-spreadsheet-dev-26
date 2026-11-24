import { xml } from "@odoo/owl";
import { compatibility, stores } from "@odoo/o-spreadsheet";
import { SpreadsheetChildEnv } from "../types";
import { WinBoxStore } from "../winbox_store";

export class WinBoxTopbarBadge extends compatibility.Component<SpreadsheetChildEnv> {
  static template = xml/* xml */ `
    <div
      t-if="this.winBoxStore.windows.length > 0"
      class="o-wb-topbar-badge d-flex align-items-center gap-1 px-2 py-1 rounded border"
      t-on-pointerdown.stop.prevent=""
      t-on-mousedown.stop.prevent=""
      title="WinBox Windows">
      <span
        class="o-wb-topbar-badge-main d-flex align-items-center gap-1"
        role="button"
        title="Tile / Restore open WinBox windows"
        t-on-click.stop="this.onBadgeClick">
        <span class="o-wb-badge-icon" aria-hidden="true">🪟</span>
        <span class="o-wb-badge-count" t-esc="this.winBoxStore.windows.length"/>
      </span>
      <button
        type="button"
        class="o-wb-topbar-badge-close border-0 bg-transparent p-0 ms-1"
        title="Close all WinBox windows"
        t-on-click.stop="this.onCloseAll">
        ✕
      </button>
    </div>
  `;

  private winBoxStore!: ReturnType<typeof stores.useStore<typeof WinBoxStore>>;

  setup(): void {
    this.winBoxStore = stores.useStore(WinBoxStore);
  }

  onBadgeClick(): void {
    const allMinimized = this.winBoxStore.windows.every((w) => w.minimized);
    if (allMinimized) {
      this.winBoxStore.restoreAll();
    } else {
      this.winBoxStore.tileWindows();
    }
  }

  onCloseAll(): void {
    this.winBoxStore.closeAll();
  }
}
