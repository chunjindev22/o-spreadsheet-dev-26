import WinBoxModule from "winbox/src/js/winbox.js";
import { WinBoxConstructor } from "./types";

let customWinBoxConstructor: WinBoxConstructor | undefined;

export function setWinBoxConstructor(ctor?: WinBoxConstructor): void {
  customWinBoxConstructor = ctor;
}

export function resolveWinBoxConstructor(): WinBoxConstructor {
  if (customWinBoxConstructor) {
    return customWinBoxConstructor;
  }

  const globalWinBox = (globalThis as { WinBox?: WinBoxConstructor }).WinBox;
  if (typeof globalWinBox === "function") {
    return globalWinBox;
  }

  const candidate =
    typeof WinBoxModule === "function"
      ? WinBoxModule
      : (WinBoxModule as { default?: WinBoxConstructor })?.default;

  if (typeof candidate === "function") {
    return candidate;
  }

  throw new Error(
    "WinBox constructor could not be resolved. Include winbox or pass `winboxConstructor` to installWinBoxPlugin()."
  );
}
