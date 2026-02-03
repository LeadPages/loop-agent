/**
 * Style utility functions for CraftJSON rendering
 */

import type {
  TRBLNumberCoords,
  VisibilityState,
  ContainerProps,
  TextProps,
  ButtonProps,
  ImageProps,
} from "../../schemas-craft";
import { rgbaToString, gradientToString } from "./color-utils";

/**
 * Convert TRBL array to CSS shorthand
 */
export function trblToCss(trbl: TRBLNumberCoords, unit: string = "px"): string {
  const [top, right, bottom, left] = trbl;

  // Optimize output
  if (top === right && right === bottom && bottom === left) {
    return `${top}${unit}`;
  }
  if (top === bottom && left === right) {
    return `${top}${unit} ${right}${unit}`;
  }
  if (left === right) {
    return `${top}${unit} ${right}${unit} ${bottom}${unit}`;
  }
  return `${top}${unit} ${right}${unit} ${bottom}${unit} ${left}${unit}`;
}

/**
 * Generate visibility CSS classes or display:none style
 */
export function visibilityToStyle(visibility: VisibilityState): string {
  const styles: string[] = [];

  if (!visibility.desktop && !visibility.tablet && !visibility.mobile) {
    return "display: none;";
  }

  // We'll handle this with responsive classes in the HTML
  return "";
}

/**
 * Generate visibility CSS classes for responsive hiding
 */
export function visibilityToClasses(visibility: VisibilityState): string {
  const classes: string[] = [];

  if (!visibility.mobile) {
    classes.push("hidden"); // Hidden by default (mobile first)
  }
  if (visibility.tablet && !visibility.mobile) {
    classes.push("md:block");
  }
  if (visibility.desktop && !visibility.tablet && !visibility.mobile) {
    classes.push("lg:block");
  }
  if (!visibility.tablet && visibility.mobile) {
    classes.push("md:hidden");
  }
  if (!visibility.desktop && visibility.tablet) {
    classes.push("lg:hidden");
  }

  return classes.join(" ");
}

/**
 * Convert flex alignment values to CSS
 */
export function alignItemsToCss(value: string): string {
  const map: Record<string, string> = {
    "flex-start": "flex-start",
    center: "center",
    "flex-end": "flex-end",
    stretch: "stretch",
  };
  return map[value] || value;
}

/**
 * Convert justify content values to CSS
 */
export function justifyContentToCss(value: string): string {
  const map: Record<string, string> = {
    "flex-start": "flex-start",
    center: "center",
    "flex-end": "flex-end",
    "space-between": "space-between",
    "space-around": "space-around",
    "space-evenly": "space-evenly",
  };
  return map[value] || value;
}

/**
 * Convert shadow level (0-5) to CSS box-shadow
 */
export function shadowToCss(level: number): string {
  const shadows: Record<number, string> = {
    0: "none",
    1: "0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)",
    2: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)",
    3: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)",
    4: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
    5: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
  };
  return shadows[Math.min(5, Math.max(0, level))] || "none";
}

/**
 * Convert image fit type to CSS object-fit
 */
export function fitTypeToCss(fitType: string): string {
  const map: Record<string, string> = {
    cover: "cover",
    contain: "contain",
    fill: "fill",
    none: "none",
    "scale-down": "scale-down",
    tile: "repeat", // For background-image
  };
  return map[fitType] || "cover";
}

/**
 * Generate CSS styles for Container props
 */
export function containerPropsToStyle(props: Partial<ContainerProps>): string {
  const styles: string[] = [];

  // Layout
  styles.push("display: flex");
  if (props.flexDirection) {
    styles.push(`flex-direction: ${props.flexDirection}`);
  }
  if (props.alignItems) {
    styles.push(`align-items: ${alignItemsToCss(props.alignItems)}`);
  }
  if (props.justifyContent) {
    styles.push(`justify-content: ${justifyContentToCss(props.justifyContent)}`);
  }
  if (props.flexWrap) {
    styles.push(`flex-wrap: ${props.flexWrap}`);
  }
  if (typeof props.gap === "number") {
    styles.push(`gap: ${props.gap}px`);
  }

  // Sizing
  if (props.width) {
    styles.push(`width: ${props.width}`);
  }
  if (props.height) {
    styles.push(`height: ${props.height}`);
  }
  if (typeof props.minWidth === "number" && props.minWidth > 0) {
    styles.push(`min-width: ${props.minWidth}px`);
  }
  if (typeof props.minHeight === "number" && props.minHeight > 0) {
    styles.push(`min-height: ${props.minHeight}px`);
  }
  if (typeof props.maxWidth === "number") {
    const unit = props.maxWidthUnit || "px";
    styles.push(`max-width: ${props.maxWidth}${unit}`);
  }

  // Flex behavior
  if (props.flexBasis) {
    styles.push(`flex-basis: ${props.flexBasis}`);
  }
  if (typeof props.flexGrow === "number") {
    styles.push(`flex-grow: ${props.flexGrow}`);
  }

  // Spacing
  if (props.padding) {
    styles.push(`padding: ${trblToCss(props.padding)}`);
  }
  if (props.margin) {
    styles.push(`margin: ${trblToCss(props.margin)}`);
  }

  // Background
  if (props.backgroundColor) {
    styles.push(`background-color: ${rgbaToString(props.backgroundColor)}`);
  }
  if (props.bgGradient) {
    styles.push(`background: ${gradientToString(props.bgGradient)}`);
  }
  if (props.bgImage) {
    styles.push(`background-image: url('${props.bgImage}')`);
    if (props.bgImageMode) {
      styles.push(`background-size: ${props.bgImageMode}`);
    }
    if (props.bgImagePosition) {
      styles.push(`background-position: ${props.bgImagePosition}`);
    }
    styles.push("background-repeat: no-repeat");
  }

  // Border
  if (props.borderRadius) {
    styles.push(`border-radius: ${trblToCss(props.borderRadius)}`);
  }
  if (typeof props.borderWidth === "number" && props.borderWidth > 0) {
    styles.push(`border-width: ${props.borderWidth}px`);
    styles.push("border-style: solid");
    if (props.borderColor) {
      styles.push(`border-color: ${rgbaToString(props.borderColor)}`);
    }
  }

  // Effects
  if (typeof props.shadow === "number" && props.shadow > 0) {
    styles.push(`box-shadow: ${shadowToCss(props.shadow)}`);
  }
  if (typeof props.opacity === "number" && props.opacity < 1) {
    styles.push(`opacity: ${props.opacity}`);
  }
  if (props.overflow) {
    styles.push(`overflow: ${props.overflow}`);
  }

  // Positioning - always include position: relative for proper containment
  if (props.position) {
    styles.push(`position: ${props.position}`);
  } else {
    // Default to relative for proper child containment
    styles.push("position: relative");
  }
  if (props.top) {
    styles.push(`top: ${props.top}`);
  }
  if (props.left) {
    styles.push(`left: ${props.left}`);
  }
  if (props.right) {
    styles.push(`right: ${props.right}`);
  }
  if (props.bottom) {
    styles.push(`bottom: ${props.bottom}`);
  }
  if (typeof props.zIndex === "number" && props.zIndex !== 0) {
    styles.push(`z-index: ${props.zIndex}`);
  }

  return styles.join("; ");
}

/**
 * Generate CSS styles for Text props
 */
export function textPropsToStyle(props: Partial<TextProps>): string {
  const styles: string[] = [];

  // Typography
  if (props.textAlign) {
    styles.push(`text-align: ${props.textAlign}`);
  }
  if (typeof props.lineHeight === "number") {
    styles.push(`line-height: ${props.lineHeight}`);
  }

  // Sizing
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

  // Spacing
  if (props.padding) {
    styles.push(`padding: ${trblToCss(props.padding)}`);
  }
  if (props.margin) {
    styles.push(`margin: ${trblToCss(props.margin)}`);
  }

  // Background
  if (props.backgroundColor) {
    styles.push(`background-color: ${rgbaToString(props.backgroundColor)}`);
  }

  // Border
  if (props.borderRadius) {
    styles.push(`border-radius: ${trblToCss(props.borderRadius)}`);
  }

  // Effects
  if (typeof props.shadow === "number" && props.shadow > 0) {
    styles.push(`box-shadow: ${shadowToCss(props.shadow)}`);
  }
  if (typeof props.opacity === "number" && props.opacity < 1) {
    styles.push(`opacity: ${props.opacity}`);
  }

  return styles.join("; ");
}

/**
 * Generate CSS styles for Button props
 */
export function buttonPropsToStyle(props: Partial<ButtonProps>): string {
  const styles: string[] = [];

  // Typography
  if (props.fontSize) {
    styles.push(`font-size: ${props.fontSize}`);
  }
  if (props.fontFamily) {
    styles.push(`font-family: '${props.fontFamily}', sans-serif`);
  }
  if (props.fontWeight) {
    styles.push(`font-weight: ${props.fontWeight}`);
  }
  if (props.fontStyle) {
    styles.push(`font-style: ${props.fontStyle}`);
  }
  if (props.textAlign) {
    styles.push(`text-align: ${props.textAlign}`);
  }
  if (typeof props.letterSpacing === "number" && props.letterSpacing !== 0) {
    styles.push(`letter-spacing: ${props.letterSpacing}px`);
  }
  if (props.color) {
    styles.push(`color: ${rgbaToString(props.color)}`);
  }

  // Background
  if (props.backgroundColor) {
    styles.push(`background-color: ${rgbaToString(props.backgroundColor)}`);
  }

  // Spacing
  if (props.padding) {
    styles.push(`padding: ${trblToCss(props.padding)}`);
  }
  if (props.margin) {
    styles.push(`margin: ${trblToCss(props.margin)}`);
  }

  // Border
  if (props.borderRadius) {
    styles.push(`border-radius: ${trblToCss(props.borderRadius)}`);
  }
  if (typeof props.borderWidth === "number" && props.borderWidth > 0) {
    styles.push(`border-width: ${props.borderWidth}px`);
    styles.push("border-style: solid");
    if (props.borderColor) {
      styles.push(`border-color: ${rgbaToString(props.borderColor)}`);
    }
  } else {
    styles.push("border: none");
  }

  // Sizing
  if (props.width) {
    styles.push(`width: ${props.width}`);
  }
  if (props.height) {
    styles.push(`height: ${props.height}`);
  }
  if (props.minWidth) {
    styles.push(`min-width: ${props.minWidth}`);
  }
  if (props.minHeight) {
    styles.push(`min-height: ${props.minHeight}`);
  }
  if (props.fillWidth) {
    styles.push("width: 100%");
  }

  // Interaction
  styles.push("cursor: pointer");
  styles.push("display: inline-flex");
  styles.push("align-items: center");
  styles.push("justify-content: center");
  styles.push("text-decoration: none");
  styles.push("transition: background-color 0.2s, transform 0.1s");

  return styles.join("; ");
}

/**
 * Generate CSS styles for Image props
 */
export function imagePropsToStyle(props: Partial<ImageProps>): string {
  const styles: string[] = [];

  // Sizing
  if (props.width) {
    styles.push(`width: ${props.width}`);
  }
  if (props.height) {
    styles.push(`height: ${props.height}`);
  }
  if (typeof props.minWidth === "number" && props.minWidth > 0) {
    styles.push(`min-width: ${props.minWidth}px`);
  }
  if (typeof props.minHeight === "number" && props.minHeight > 0) {
    styles.push(`min-height: ${props.minHeight}px`);
  }
  if (typeof props.maxWidth === "number") {
    const unit = props.maxWidthUnit || "px";
    styles.push(`max-width: ${props.maxWidth}${unit}`);
  }

  // Display
  if (props.fitType) {
    styles.push(`object-fit: ${fitTypeToCss(props.fitType)}`);
  }
  if (props.objectPosition) {
    styles.push(`object-position: ${props.objectPosition}`);
  }
  if (typeof props.opacity === "number" && props.opacity < 1) {
    styles.push(`opacity: ${props.opacity}`);
  }

  // Spacing
  if (props.padding) {
    styles.push(`padding: ${trblToCss(props.padding)}`);
  }
  if (props.margin) {
    styles.push(`margin: ${trblToCss(props.margin)}`);
  }

  // Border
  if (props.borderRadius) {
    styles.push(`border-radius: ${trblToCss(props.borderRadius)}`);
  }
  if (typeof props.borderWidth === "number" && props.borderWidth > 0) {
    styles.push(`border-width: ${props.borderWidth}px`);
    styles.push("border-style: solid");
    if (props.borderColor) {
      styles.push(`border-color: ${rgbaToString(props.borderColor)}`);
    }
  }

  // Display
  styles.push("display: block");

  return styles.join("; ");
}
