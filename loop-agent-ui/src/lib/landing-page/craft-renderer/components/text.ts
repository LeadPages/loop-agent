/**
 * Text component renderer
 */

import type { TextProps, SlateDescendant, SlateText, InteractionEvent } from "../../schemas-craft";
import { textPropsToStyle, visibilityToClasses } from "../utils/style-utils";
import { rgbaToString } from "../utils/color-utils";

/**
 * Responsive overrides type
 */
interface ResponsiveOverrides {
  tablet: Record<string, unknown>;
  mobile: Record<string, unknown>;
}

/**
 * Render Text node to HTML div with rich text content
 */
export function renderText(
  nodeId: string,
  props: Partial<TextProps>,
  responsive: ResponsiveOverrides = { tablet: {}, mobile: {} }
): string {
  const style = textPropsToStyle(props);
  const visibilityClasses = props.visibility
    ? visibilityToClasses(props.visibility)
    : "";

  // Render Slate content to HTML
  const textContent = renderSlateContent(props.textStyles || []);

  // Generate responsive CSS
  const responsiveCss = generateTextResponsiveCss(nodeId, props, responsive);

  return `<div id="${nodeId}" class="craft-text ${visibilityClasses}" style="${style}">${textContent}</div>${responsiveCss}`;
}

/**
 * Render Slate descendants to HTML
 */
function renderSlateContent(descendants: SlateDescendant[]): string {
  return descendants
    .map((para) => {
      const childrenHtml = para.children
        .map((child) => renderSlateText(child))
        .join("");
      return `<p style="margin: 0;">${childrenHtml}</p>`;
    })
    .join("");
}

/**
 * Render a single Slate text node to HTML span
 */
function renderSlateText(text: SlateText): string {
  if (!text.text) {
    return "";
  }

  const styles: string[] = [];

  // Typography
  if (text.fontFamily) {
    styles.push(`font-family: '${text.fontFamily}', sans-serif`);
  }
  if (text.fontSize) {
    styles.push(`font-size: ${text.fontSize}`);
  }
  if (text.fontWeight) {
    styles.push(`font-weight: ${text.fontWeight}`);
  }
  if (text.fontStyle) {
    styles.push(`font-style: ${text.fontStyle}`);
  }
  if (text.color) {
    styles.push(`color: ${rgbaToString(text.color)}`);
  }
  if (text.textTransform) {
    styles.push(`text-transform: ${text.textTransform}`);
  }
  if (typeof text.letterSpacing === "number" && text.letterSpacing !== 0) {
    styles.push(`letter-spacing: ${text.letterSpacing}px`);
  }

  // Formatting
  if (text.bold) {
    styles.push("font-weight: bold");
  }
  if (text.italic) {
    styles.push("font-style: italic");
  }
  if (text.underline || text.textDecoration === "underline") {
    styles.push("text-decoration: underline");
  }
  if (text.textDecoration === "line-through") {
    styles.push("text-decoration: line-through");
  }

  const styleString = styles.length > 0 ? ` style="${styles.join("; ")}"` : "";

  // Handle links
  if (text.clickEvent && text.clickEvent.eventType !== "nolink") {
    const href = getHrefFromClickEvent(text.clickEvent);
    const target = text.clickEvent.eventData?.newTab ? ' target="_blank"' : "";
    const rel = text.clickEvent.eventData?.useNofollow ? ' rel="nofollow"' : "";
    return `<a href="${href}"${target}${rel}${styleString}>${escapeHtml(text.text)}</a>`;
  }

  return `<span${styleString}>${escapeHtml(text.text)}</span>`;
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
 * Generate responsive CSS for text node
 */
function generateTextResponsiveCss(
  nodeId: string,
  props: Partial<TextProps>,
  responsive: ResponsiveOverrides
): string {
  const rules: string[] = [];

  // Tablet overrides
  if (responsive.tablet && Object.keys(responsive.tablet).length > 0) {
    const tabletProps = responsive.tablet as Partial<TextProps>;
    const tabletStyles = textPropsToResponsiveStyle(tabletProps);
    const tabletTextStyles = tabletProps.textStyles
      ? getTextStylesCss(tabletProps.textStyles)
      : "";

    if (tabletStyles || tabletTextStyles) {
      rules.push(`@media (min-width: 768px) and (max-width: 1023px) {
        #${nodeId} { ${tabletStyles} }
        ${tabletTextStyles ? `#${nodeId} span, #${nodeId} p { ${tabletTextStyles} }` : ""}
      }`);
    }
  }

  // Mobile overrides
  if (responsive.mobile && Object.keys(responsive.mobile).length > 0) {
    const mobileProps = responsive.mobile as Partial<TextProps>;
    const mobileStyles = textPropsToResponsiveStyle(mobileProps);
    const mobileTextStyles = mobileProps.textStyles
      ? getTextStylesCss(mobileProps.textStyles)
      : "";

    if (mobileStyles || mobileTextStyles) {
      rules.push(`@media (max-width: 767px) {
        #${nodeId} { ${mobileStyles} }
        ${mobileTextStyles ? `#${nodeId} span { ${mobileTextStyles} }` : ""}
      }`);
    }
  }

  if (rules.length === 0) {
    return "";
  }

  return `<style>${rules.join("\n")}</style>`;
}

/**
 * Convert text props to responsive CSS
 */
function textPropsToResponsiveStyle(props: Partial<TextProps>): string {
  const styles: string[] = [];

  if (props.textAlign) {
    styles.push(`text-align: ${props.textAlign}`);
  }
  if (typeof props.lineHeight === "number") {
    styles.push(`line-height: ${props.lineHeight}`);
  }
  if (typeof props.maxWidth === "number") {
    const unit = props.maxWidthUnit || "px";
    styles.push(`max-width: ${props.maxWidth}${unit}`);
  }
  if (props.padding) {
    const [t, r, b, l] = props.padding;
    styles.push(`padding: ${t}px ${r}px ${b}px ${l}px`);
  }

  return styles.join("; ");
}

/**
 * Extract font styles from textStyles for CSS
 */
function getTextStylesCss(textStyles: SlateDescendant[]): string {
  const styles: string[] = [];

  if (textStyles.length > 0 && textStyles[0].children.length > 0) {
    const firstText = textStyles[0].children[0];

    if (firstText.fontSize) {
      styles.push(`font-size: ${firstText.fontSize} !important`);
    }
    if (firstText.fontWeight) {
      styles.push(`font-weight: ${firstText.fontWeight} !important`);
    }
  }

  return styles.join("; ");
}
