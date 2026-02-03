/**
 * CraftJSON Renderer Module
 * Converts CraftJSON to HTML documents
 */

// Main renderer
export {
  renderCraftJsonToHtml,
  extractFontsFromCraftJson,
  extractColorsFromCraftJson,
  type RenderOptions,
} from "./render-to-html";

// Component renderers (for advanced usage)
export { renderPage, getPageBodyStyles, getPageResponsiveStyles } from "./components/page";
export { renderContainer, hasResponsiveOverrides } from "./components/container";
export { renderText } from "./components/text";
export { renderButton } from "./components/button";
export { renderImage, getPlaceholderUrl, isValidImageUrl } from "./components/image";

// Utility functions
export {
  rgbaToString,
  rgbaToHex,
  rgbaToHexa,
  hexToRgba,
  gradientToString,
  isLightColor,
  getContrastingColor,
  darkenColor,
  lightenColor,
} from "./utils/color-utils";

export {
  trblToCss,
  visibilityToStyle,
  visibilityToClasses,
  shadowToCss,
  fitTypeToCss,
  containerPropsToStyle,
  textPropsToStyle,
  buttonPropsToStyle,
  imagePropsToStyle,
} from "./utils/style-utils";
