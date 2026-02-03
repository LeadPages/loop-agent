/**
 * Container component renderer
 */

import type { ContainerProps } from "../../schemas-craft";
import { containerPropsToStyle, visibilityToClasses } from "../utils/style-utils";

/**
 * Responsive overrides type
 */
interface ResponsiveOverrides {
  tablet: Record<string, unknown>;
  mobile: Record<string, unknown>;
}

/**
 * Render Container node to HTML div
 */
export function renderContainer(
  nodeId: string,
  props: Partial<ContainerProps>,
  childrenHtml: string,
  responsive: ResponsiveOverrides = { tablet: {}, mobile: {} }
): string {
  const style = containerPropsToStyle(props);
  const visibilityClasses = props.visibility
    ? visibilityToClasses(props.visibility)
    : "";

  // Generate responsive classes
  const responsiveClasses: string[] = [];

  // Generate responsive CSS for this container
  const responsiveCss = generateContainerResponsiveCss(nodeId, responsive);

  return `<div id="${nodeId}" class="craft-container ${visibilityClasses} ${responsiveClasses.join(
    " "
  )}" style="${style}">${childrenHtml}</div>${responsiveCss}`;
}

/**
 * Generate inline style tag for responsive overrides
 */
function generateContainerResponsiveCss(
  nodeId: string,
  responsive: ResponsiveOverrides
): string {
  const rules: string[] = [];

  // Tablet overrides (768px+)
  if (responsive.tablet && Object.keys(responsive.tablet).length > 0) {
    const tabletStyles = containerPropsToResponsiveStyle(responsive.tablet as Partial<ContainerProps>);
    if (tabletStyles) {
      rules.push(`@media (min-width: 768px) and (max-width: 1023px) {
        #${nodeId} { ${tabletStyles} }
      }`);
    }
  }

  // Mobile overrides (< 768px)
  if (responsive.mobile && Object.keys(responsive.mobile).length > 0) {
    const mobileStyles = containerPropsToResponsiveStyle(responsive.mobile as Partial<ContainerProps>);
    if (mobileStyles) {
      rules.push(`@media (max-width: 767px) {
        #${nodeId} { ${mobileStyles} }
      }`);
    }
  }

  if (rules.length === 0) {
    return "";
  }

  return `<style>${rules.join("\n")}</style>`;
}

/**
 * Convert partial container props to CSS (for responsive overrides)
 */
function containerPropsToResponsiveStyle(props: Partial<ContainerProps>): string {
  const styles: string[] = [];

  if (props.flexDirection) {
    styles.push(`flex-direction: ${props.flexDirection}`);
  }
  if (props.alignItems) {
    styles.push(`align-items: ${props.alignItems}`);
  }
  if (props.justifyContent) {
    styles.push(`justify-content: ${props.justifyContent}`);
  }
  if (typeof props.gap === "number") {
    styles.push(`gap: ${props.gap}px`);
  }
  if (props.padding) {
    const [t, r, b, l] = props.padding;
    styles.push(`padding: ${t}px ${r}px ${b}px ${l}px`);
  }
  if (props.margin) {
    const [t, r, b, l] = props.margin;
    styles.push(`margin: ${t}px ${r}px ${b}px ${l}px`);
  }
  if (props.flexBasis) {
    styles.push(`flex-basis: ${props.flexBasis}`);
  }
  if (typeof props.flexGrow === "number") {
    styles.push(`flex-grow: ${props.flexGrow}`);
  }
  if (props.width) {
    styles.push(`width: ${props.width}`);
  }
  if (typeof props.maxWidth === "number") {
    const unit = props.maxWidthUnit || "px";
    styles.push(`max-width: ${props.maxWidth}${unit}`);
  }
  if (typeof props.minHeight === "number") {
    styles.push(`min-height: ${props.minHeight}px`);
  }

  return styles.join("; ");
}

/**
 * Check if container has responsive overrides
 */
export function hasResponsiveOverrides(responsive: ResponsiveOverrides): boolean {
  return Boolean(
    (responsive.tablet && Object.keys(responsive.tablet).length > 0) ||
    (responsive.mobile && Object.keys(responsive.mobile).length > 0)
  );
}
