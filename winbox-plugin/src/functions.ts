import {
  AddFunctionDescription,
  Arg,
  FunctionResultObject,
  Maybe,
  helpers,
  isMatrix,
  links,
} from "@odoo/o-spreadsheet";
import { buildWinBoxUrl, sanitizeLinkLabel, withHttps } from "./url_scheme";

function asScalar(argVal: Arg): Maybe<FunctionResultObject> {
  if (isMatrix(argVal)) {
    return argVal[0]?.[0];
  }
  return argVal;
}

function parseOptionalDimension(argVal: Arg): number | string | undefined {
  const scalar = asScalar(argVal);
  if (!scalar || scalar.value === null || scalar.value === undefined || scalar.value === "") {
    return undefined;
  }
  const str = helpers.toString(scalar).trim();
  if (!str) {
    return undefined;
  }
  if (/^\d+(\.\d+)?$/.test(str)) {
    return Number(str);
  }
  return str;
}

export const WINBOX_FUNCTION = {
  description: "Creates a clickable spreadsheet link that opens a URL or HTML view inside a floating WinBox window.",
  args: [
    helpers.arg("url (string)", "The target URL (or inline HTML prefixed with 'html:' or '<...') to open in WinBox."),
    helpers.arg("link_label (string, optional)", "The display label shown in the cell and window title."),
    helpers.arg("width (string, optional)", "Initial window width in pixels (e.g. 820) or percentage (e.g. '60%')."),
    helpers.arg("height (string, optional)", "Initial window height in pixels (e.g. 540) or percentage (e.g. '70%')."),
    helpers.arg("options (string, optional)", "Space/comma separated flags: modal, max, min, fullscreen, split-right, split-left, split-top, split-bottom, new, bg=#hex."),
  ],
  compute: function (
    url: Arg,
    linkLabel: Arg,
    width: Arg,
    height: Arg,
    options: Arg
  ): FunctionResultObject {
    const rawTarget = helpers.toString(asScalar(url)).trim();
    const scalarLabel = asScalar(linkLabel);
    const rawLabel = scalarLabel ? helpers.toString(scalarLabel).trim() : "";
    const parsedWidth = parseOptionalDimension(width);
    const parsedHeight = parseOptionalDimension(height);
    const scalarOptions = asScalar(options);
    const rawOptions = scalarOptions ? helpers.toString(scalarOptions).trim() : "";

    if (!rawTarget) {
      return { value: rawLabel };
    }

    const isInlineHtml = rawTarget.toLowerCase().startsWith("html:") || rawTarget.startsWith("<");
    const htmlContent = isInlineHtml
      ? rawTarget.toLowerCase().startsWith("html:")
        ? rawTarget.slice(5).trim()
        : rawTarget
      : undefined;
    const normalizedUrl = isInlineHtml ? undefined : withHttps(rawTarget);

    const displayLabel = sanitizeLinkLabel(
      rawLabel || normalizedUrl || "Open HTML Window"
    );

    const winboxUrl = buildWinBoxUrl({
      url: normalizedUrl,
      html: htmlContent,
      title: rawLabel || normalizedUrl || "HTML View",
      width: parsedWidth,
      height: parsedHeight,
      options: rawOptions || undefined,
    });

    return { value: links.markdownLink(displayLabel, winboxUrl) };
  },
  isExported: false,
} satisfies AddFunctionDescription;

export const WINBOX_HTML_FUNCTION = {
  description: "Creates a clickable cell link that renders custom HTML inside a floating WinBox window.",
  args: [
    helpers.arg("html (string)", "HTML markup to render inside the WinBox window body."),
    helpers.arg("title (string, optional)", "Window title and cell display label."),
    helpers.arg("width (string, optional)", "Initial window width in pixels or percentage."),
    helpers.arg("height (string, optional)", "Initial window height in pixels or percentage."),
    helpers.arg("options (string, optional)", "Space/comma separated flags: modal, max, min, fullscreen, split-right, split-left, split-top, split-bottom, new, bg=#hex."),
  ],
  compute: function (
    html: Arg,
    title: Arg,
    width: Arg,
    height: Arg,
    options: Arg
  ): FunctionResultObject {
    const rawHtml = helpers.toString(asScalar(html));
    const scalarTitle = asScalar(title);
    const rawTitle = scalarTitle ? helpers.toString(scalarTitle).trim() : "";
    const parsedWidth = parseOptionalDimension(width);
    const parsedHeight = parseOptionalDimension(height);
    const scalarOptions = asScalar(options);
    const rawOptions = scalarOptions ? helpers.toString(scalarOptions).trim() : "";

    if (!rawHtml.trim()) {
      return { value: rawTitle };
    }

    const displayLabel = sanitizeLinkLabel(rawTitle || "HTML View");
    const winboxUrl = buildWinBoxUrl({
      html: rawHtml,
      title: displayLabel,
      width: parsedWidth,
      height: parsedHeight,
      options: rawOptions || undefined,
    });

    return { value: links.markdownLink(displayLabel, winboxUrl) };
  },
  isExported: false,
} satisfies AddFunctionDescription;
