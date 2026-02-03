/**
 * Button component renderer
 */

import type { ButtonProps, InteractionEvent } from "../../schemas-craft";
import { buttonPropsToStyle, visibilityToClasses } from "../utils/style-utils";
import { rgbaToString, darkenColor } from "../utils/color-utils";

/**
 * Responsive overrides type
 */
interface ResponsiveOverrides {
  tablet: Record<string, unknown>;
  mobile: Record<string, unknown>;
}

/**
 * Render Button node to HTML a or button element
 */
export function renderButton(
  nodeId: string,
  props: Partial<ButtonProps>,
  responsive: ResponsiveOverrides = { tablet: {}, mobile: {} }
): string {
  const style = buttonPropsToStyle(props);
  const visibilityClasses = props.visibility
    ? visibilityToClasses(props.visibility)
    : "";

  const text = props.text || "Button";

  // Get click event details
  const clickEvent = props.clickEvent || { eventType: "nolink", eventData: null };
  const isLink = clickEvent.eventType !== "nolink" && clickEvent.eventData?.url;

  // Generate hover styles
  const hoverCss = generateButtonHoverCss(nodeId, props);

  // Generate responsive CSS
  const responsiveCss = generateButtonResponsiveCss(nodeId, responsive);

  if (isLink) {
    const href = getHrefFromClickEvent(clickEvent);
    const target = clickEvent.eventData?.newTab ? ' target="_blank"' : "";
    const rel = clickEvent.eventData?.useNofollow
      ? ' rel="nofollow noopener"'
      : clickEvent.eventData?.newTab
      ? ' rel="noopener"'
      : "";

    return `<a id="${nodeId}" href="${href}"${target}${rel} class="craft-button ${visibilityClasses}" style="${style}">${escapeHtml(text)}</a>${hoverCss}${responsiveCss}`;
  }

  return `<button id="${nodeId}" class="craft-button ${visibilityClasses}" style="${style}" type="button">${escapeHtml(text)}</button>${hoverCss}${responsiveCss}`;
}

/**
 * Get href from click event
 */
function getHrefFromClickEvent(event: InteractionEvent): string {
  if (!event.eventData?.url) {
    return "#";
  }

  switch (event.eventType) {
    case "EXTERNAL_LINK":
      return event.eventData.url;
    case "SECTION_LINK":
      return event.eventData.url;
    case "EMAIL_LINK":
      return `mailto:${event.eventData.url}`;
    default:
      return "#";
  }
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Generate hover state CSS for button
 */
function generateButtonHoverCss(
  nodeId: string,
  props: Partial<ButtonProps>
): string {
  const hoverStyles: string[] = [];

  // Use explicit hover colors or darken the background
  if (props.hoverBackgroundColor) {
    hoverStyles.push(
      `background-color: ${rgbaToString(props.hoverBackgroundColor)} !important`
    );
  } else if (props.backgroundColor) {
    const darkerBg = darkenColor(props.backgroundColor, 10);
    hoverStyles.push(`background-color: ${rgbaToString(darkerBg)} !important`);
  }

  if (props.hoverTextColor) {
    hoverStyles.push(`color: ${rgbaToString(props.hoverTextColor)} !important`);
  }

  if (props.hoverBorderColor) {
    hoverStyles.push(
      `border-color: ${rgbaToString(props.hoverBorderColor)} !important`
    );
  }

  // Add subtle scale transform
  hoverStyles.push("transform: translateY(-1px)");

  if (hoverStyles.length === 0) {
    return "";
  }

  return `<style>
    #${nodeId}:hover {
      ${hoverStyles.join("; ")};
    }
    #${nodeId}:active {
      transform: translateY(0);
    }
  </style>`;
}

/**
 * Generate responsive CSS for button
 */
function generateButtonResponsiveCss(
  nodeId: string,
  responsive: ResponsiveOverrides
): string {
  const rules: string[] = [];

  // Tablet overrides
  if (responsive.tablet && Object.keys(responsive.tablet).length > 0) {
    const tabletStyles = buttonPropsToResponsiveStyle(responsive.tablet as Partial<ButtonProps>);
    if (tabletStyles) {
      rules.push(`@media (min-width: 768px) and (max-width: 1023px) {
        #${nodeId} { ${tabletStyles} }
      }`);
    }
  }

  // Mobile overrides
  if (responsive.mobile && Object.keys(responsive.mobile).length > 0) {
    const mobileStyles = buttonPropsToResponsiveStyle(responsive.mobile as Partial<ButtonProps>);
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
 * Convert button props to responsive CSS
 */
function buttonPropsToResponsiveStyle(props: Partial<ButtonProps>): string {
  const styles: string[] = [];

  if (props.fontSize) {
    styles.push(`font-size: ${props.fontSize}`);
  }
  if (props.padding) {
    const [t, r, b, l] = props.padding;
    styles.push(`padding: ${t}px ${r}px ${b}px ${l}px`);
  }
  if (props.fillWidth) {
    styles.push("width: 100%");
  }
  if (props.width) {
    styles.push(`width: ${props.width}`);
  }

  return styles.join("; ");
}
