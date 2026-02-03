/**
 * Color utility functions for CraftJSON rendering
 */

import type { RGBA, Gradient } from "../../schemas-craft";

/**
 * Convert RGBA object to CSS rgba() string
 */
export function rgbaToString(color: RGBA): string {
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`;
}

/**
 * Convert RGBA object to hex string (without alpha)
 */
export function rgbaToHex(color: RGBA): string {
  const r = color.r.toString(16).padStart(2, "0");
  const g = color.g.toString(16).padStart(2, "0");
  const b = color.b.toString(16).padStart(2, "0");
  return `#${r}${g}${b}`;
}

/**
 * Convert RGBA object to hex string with alpha
 */
export function rgbaToHexa(color: RGBA): string {
  const r = color.r.toString(16).padStart(2, "0");
  const g = color.g.toString(16).padStart(2, "0");
  const b = color.b.toString(16).padStart(2, "0");
  const a = Math.round(color.a * 255)
    .toString(16)
    .padStart(2, "0");
  return `#${r}${g}${b}${a}`;
}

/**
 * Convert hex string to RGBA object
 */
export function hexToRgba(hex: string, alpha: number = 1): RGBA {
  // Remove # if present
  hex = hex.replace(/^#/, "");

  // Handle 3-character hex
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }

  // Handle 8-character hex with alpha
  if (hex.length === 8) {
    alpha = parseInt(hex.slice(6, 8), 16) / 255;
    hex = hex.slice(0, 6);
  }

  const result = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
        a: alpha,
      }
    : { r: 0, g: 0, b: 0, a: 1 };
}

/**
 * Convert gradient to CSS linear-gradient or radial-gradient string
 */
export function gradientToString(gradient: Gradient): string {
  const stops = gradient.stops
    .map((stop) => `${stop.hexa} ${Math.round(stop.position * 100)}%`)
    .join(", ");

  if (gradient.type === "Radial") {
    return `radial-gradient(circle, ${stops})`;
  }

  // Linear gradient
  const angle = gradient.angle || 180;
  return `linear-gradient(${angle}deg, ${stops})`;
}

/**
 * Check if a color is light (for determining text contrast)
 */
export function isLightColor(color: RGBA): boolean {
  // Calculate relative luminance
  const luminance = (0.299 * color.r + 0.587 * color.g + 0.114 * color.b) / 255;
  return luminance > 0.5;
}

/**
 * Get contrasting text color (black or white) for a background
 */
export function getContrastingColor(background: RGBA): RGBA {
  return isLightColor(background)
    ? { r: 0, g: 0, b: 0, a: 1 }
    : { r: 255, g: 255, b: 255, a: 1 };
}

/**
 * Darken a color by a percentage
 */
export function darkenColor(color: RGBA, percent: number): RGBA {
  const factor = 1 - percent / 100;
  return {
    r: Math.max(0, Math.round(color.r * factor)),
    g: Math.max(0, Math.round(color.g * factor)),
    b: Math.max(0, Math.round(color.b * factor)),
    a: color.a,
  };
}

/**
 * Lighten a color by a percentage
 */
export function lightenColor(color: RGBA, percent: number): RGBA {
  const factor = percent / 100;
  return {
    r: Math.min(255, Math.round(color.r + (255 - color.r) * factor)),
    g: Math.min(255, Math.round(color.g + (255 - color.g) * factor)),
    b: Math.min(255, Math.round(color.b + (255 - color.b) * factor)),
    a: color.a,
  };
}
