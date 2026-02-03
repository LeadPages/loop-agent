/**
 * Page component renderer
 */

import type { PageProps, RGBA } from "../../schemas-craft";
import { rgbaToString } from "../utils/color-utils";
import { trblToCss } from "../utils/style-utils";

/**
 * Responsive overrides type
 */
interface ResponsiveOverrides {
  tablet: Record<string, unknown>;
  mobile: Record<string, unknown>;
}

/**
 * Render Page node to HTML wrapper (body styles)
 */
export function renderPage(
  props: Partial<PageProps>,
  childrenHtml: string,
  responsive: ResponsiveOverrides = { tablet: {}, mobile: {} }
): string {
  const styles: string[] = [];

  // Layout
  styles.push("display: flex");
  styles.push("flex-direction: column");
  styles.push("min-height: 100vh");
  styles.push("position: relative");
  styles.push("overflow-x: hidden");

  // Sizing
  if (props.maxWidth) {
    styles.push(`max-width: ${props.maxWidth}`);
  }
  if (props.height) {
    styles.push(`height: ${props.height}`);
  }

  // Spacing
  if (props.padding) {
    styles.push(`padding: ${trblToCss(props.padding)}`);
  }
  if (typeof props.gap === "number" && props.gap > 0) {
    styles.push(`gap: ${props.gap}px`);
  }

  // Background
  if (props.backgroundColor) {
    styles.push(`background-color: ${rgbaToString(props.backgroundColor)}`);
  }

  // Background image
  if (props.bgImage) {
    styles.push(`background-image: url('${props.bgImage}')`);
    if (props.bgImageMode) {
      styles.push(`background-size: ${props.bgImageMode}`);
    }
    if (props.bgImagePosition) {
      styles.push(`background-position: ${props.bgImagePosition}`);
    }
    styles.push("background-repeat: no-repeat");
    if (typeof props.bgImageOpacity === "number" && props.bgImageOpacity < 100) {
      styles.push(`--bg-opacity: ${props.bgImageOpacity / 100}`);
    }
  }

  // Border radius (rarely used on Page, but supported)
  if (typeof props.radius === "number" && props.radius > 0) {
    styles.push(`border-radius: ${props.radius}px`);
  }

  const styleString = styles.join("; ");

  // Generate responsive CSS for page
  const responsiveCss = generatePageResponsiveCss(responsive);

  return `<div class="page-wrapper" style="${styleString}">${childrenHtml}</div>${responsiveCss}`;
}

/**
 * Get Page styles for body element
 */
export function getPageBodyStyles(props: Partial<PageProps>): string {
  const styles: string[] = [];

  styles.push("margin: 0");
  styles.push("padding: 0");
  styles.push("min-height: 100vh");
  styles.push("overflow-x: hidden");

  if (props.backgroundColor) {
    styles.push(`background-color: ${rgbaToString(props.backgroundColor)}`);
  }

  return styles.join("; ");
}

/**
 * Generate responsive CSS for page
 */
function generatePageResponsiveCss(responsive: ResponsiveOverrides): string {
  const rules: string[] = [];

  if (responsive.tablet && Object.keys(responsive.tablet).length > 0) {
    const tabletStyles = pagePropsToResponsiveStyle(responsive.tablet as Partial<PageProps>);
    if (tabletStyles) {
      rules.push(`@media (min-width: 768px) and (max-width: 1023px) {
        .page-wrapper { ${tabletStyles} }
      }`);
    }
  }

  if (responsive.mobile && Object.keys(responsive.mobile).length > 0) {
    const mobileStyles = pagePropsToResponsiveStyle(responsive.mobile as Partial<PageProps>);
    if (mobileStyles) {
      rules.push(`@media (max-width: 767px) {
        .page-wrapper { ${mobileStyles} }
      }`);
    }
  }

  if (rules.length === 0) {
    return "";
  }

  return `<style>${rules.join("\n")}</style>`;
}

/**
 * Convert page props to responsive CSS
 */
function pagePropsToResponsiveStyle(props: Partial<PageProps>): string {
  const styles: string[] = [];

  if (props.padding) {
    styles.push(`padding: ${trblToCss(props.padding)}`);
  }
  if (typeof props.gap === "number") {
    styles.push(`gap: ${props.gap}px`);
  }
  if (props.backgroundColor) {
    styles.push(`background-color: ${rgbaToString(props.backgroundColor)}`);
  }

  return styles.join("; ");
}

/**
 * Generate responsive style overrides for Page (legacy function for compatibility)
 */
export function getPageResponsiveStyles(responsive: ResponsiveOverrides): {
  tablet: string;
  mobile: string;
} {
  return {
    tablet: pagePropsToResponsiveStyle(responsive.tablet as Partial<PageProps>),
    mobile: pagePropsToResponsiveStyle(responsive.mobile as Partial<PageProps>),
  };
}
