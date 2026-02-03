/**
 * Image component renderer
 */

import type { ImageProps, InteractionEvent } from "../../schemas-craft";
import { imagePropsToStyle, visibilityToClasses } from "../utils/style-utils";

/**
 * Responsive overrides type
 */
interface ResponsiveOverrides {
  tablet: Record<string, unknown>;
  mobile: Record<string, unknown>;
}

/**
 * Render Image node to HTML img element
 */
export function renderImage(
  nodeId: string,
  props: Partial<ImageProps>,
  responsive: ResponsiveOverrides = { tablet: {}, mobile: {} }
): string {
  const style = imagePropsToStyle(props);
  const visibilityClasses = props.visibility
    ? visibilityToClasses(props.visibility)
    : "";

  const src = props.src || "";
  const alt = props.alt || "";

  // Generate responsive CSS
  const responsiveCss = generateImageResponsiveCss(nodeId, responsive);

  const imgHtml = `<img id="${nodeId}" src="${escapeAttr(src)}" alt="${escapeAttr(alt)}" class="craft-image ${visibilityClasses}" style="${style}" loading="lazy" />`;

  // Wrap in link if clickEvent is defined
  if (props.clickEvent && props.clickEvent.eventType !== "nolink") {
    const href = getHrefFromClickEvent(props.clickEvent);
    const target = props.clickEvent.eventData?.newTab ? ' target="_blank"' : "";
    const rel = props.clickEvent.eventData?.useNofollow
      ? ' rel="nofollow noopener"'
      : props.clickEvent.eventData?.newTab
      ? ' rel="noopener"'
      : "";

    return `<a href="${href}"${target}${rel} style="display: block; text-decoration: none;">${imgHtml}</a>${responsiveCss}`;
  }

  return `${imgHtml}${responsiveCss}`;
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
 * Escape HTML attribute value
 */
function escapeAttr(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Generate responsive CSS for image
 */
function generateImageResponsiveCss(
  nodeId: string,
  responsive: ResponsiveOverrides
): string {
  const rules: string[] = [];

  // Tablet overrides
  if (responsive.tablet && Object.keys(responsive.tablet).length > 0) {
    const tabletStyles = imagePropsToResponsiveStyle(responsive.tablet as Partial<ImageProps>);
    if (tabletStyles) {
      rules.push(`@media (min-width: 768px) and (max-width: 1023px) {
        #${nodeId} { ${tabletStyles} }
      }`);
    }
  }

  // Mobile overrides
  if (responsive.mobile && Object.keys(responsive.mobile).length > 0) {
    const mobileStyles = imagePropsToResponsiveStyle(responsive.mobile as Partial<ImageProps>);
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
 * Convert image props to responsive CSS
 */
function imagePropsToResponsiveStyle(props: Partial<ImageProps>): string {
  const styles: string[] = [];

  if (props.width) {
    styles.push(`width: ${props.width}`);
  }
  if (props.height) {
    styles.push(`height: ${props.height}`);
  }
  if (typeof props.maxWidth === "number") {
    const unit = props.maxWidthUnit || "px";
    styles.push(`max-width: ${props.maxWidth}${unit}`);
  }
  if (props.flexBasis) {
    styles.push(`flex-basis: ${props.flexBasis}`);
  }
  if (props.objectPosition) {
    styles.push(`object-position: ${props.objectPosition}`);
  }

  return styles.join("; ");
}

/**
 * Generate placeholder image URL for missing images
 */
export function getPlaceholderUrl(width: number = 800, height: number = 600): string {
  return `https://via.placeholder.com/${width}x${height}/f3f4f6/9ca3af?text=Image`;
}

/**
 * Validate image URL
 */
export function isValidImageUrl(url: string): boolean {
  if (!url) return false;

  try {
    const parsed = new URL(url);
    return ["http:", "https:", "data:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}
