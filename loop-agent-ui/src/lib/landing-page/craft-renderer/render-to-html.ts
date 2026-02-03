/**
 * Main CraftJSON to HTML renderer
 */

import type {
  CraftJSON,
  SerializedNode,
  PageProps,
  ContainerProps,
  TextProps,
  ButtonProps,
  ImageProps,
  NodeCustom,
} from "../schemas-craft";
import { renderPage, getPageBodyStyles } from "./components/page";
import { renderContainer } from "./components/container";
import { renderText } from "./components/text";
import { renderButton } from "./components/button";
import { renderImage } from "./components/image";
import { rgbaToHex } from "./utils/color-utils";

/**
 * Rendering options
 */
export interface RenderOptions {
  /** Include Tailwind CDN script */
  includeTailwind?: boolean;
  /** Custom fonts to include via Google Fonts */
  fonts?: string[];
  /** Brand colors for Tailwind config */
  brandColors?: {
    primary?: string;
    secondary?: string;
    accent?: string;
  };
  /** Page title */
  title?: string;
  /** Meta description */
  description?: string;
}

const DEFAULT_OPTIONS: RenderOptions = {
  includeTailwind: true,
  fonts: ["Inter"],
  brandColors: {},
  title: "Landing Page",
  description: "",
};

/**
 * Get responsive overrides from node custom metadata
 */
export function getResponsiveOverrides(custom?: NodeCustom): {
  tablet: Record<string, unknown>;
  mobile: Record<string, unknown>;
} {
  return {
    tablet: custom?.detachablePropsState?.tablet || {},
    mobile: custom?.detachablePropsState?.mobile || {},
  };
}

/**
 * Render CraftJSON to complete HTML document
 */
export function renderCraftJsonToHtml(
  craftJson: CraftJSON,
  options: RenderOptions = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Get ROOT node
  const rootNode = craftJson.ROOT;
  if (!rootNode || rootNode.type.resolvedName !== "Page") {
    throw new Error("Invalid CraftJSON: ROOT must be a Page node");
  }

  // Render all children recursively
  const pageContent = renderChildren(rootNode.nodes, craftJson);

  // Get responsive overrides for page
  const responsive = getResponsiveOverrides(rootNode.custom);

  // Wrap in page container
  const pageHtml = renderPage(
    rootNode.props as Partial<PageProps>,
    pageContent,
    responsive
  );

  // Build complete HTML document
  return buildHtmlDocument(pageHtml, rootNode.props as Partial<PageProps>, opts);
}

/**
 * Render array of child node IDs
 */
function renderChildren(nodeIds: string[], craftJson: CraftJSON): string {
  return nodeIds
    .map((nodeId) => renderNode(nodeId, craftJson))
    .filter(Boolean)
    .join("\n");
}

/**
 * Render a single node by ID
 */
function renderNode(nodeId: string, craftJson: CraftJSON): string {
  const node = craftJson[nodeId] as SerializedNode | undefined;

  if (!node || typeof node === "number") {
    console.warn(`[craft-renderer] Node not found: ${nodeId}`);
    return "";
  }

  const componentType = node.type.resolvedName;
  const responsive = getResponsiveOverrides(node.custom);

  switch (componentType) {
    case "Container": {
      const childrenHtml = renderChildren(node.nodes, craftJson);
      return renderContainer(
        nodeId,
        node.props as Partial<ContainerProps>,
        childrenHtml,
        responsive
      );
    }

    case "Text":
      return renderText(
        nodeId,
        node.props as Partial<TextProps>,
        responsive
      );

    case "Button":
      return renderButton(
        nodeId,
        node.props as Partial<ButtonProps>,
        responsive
      );

    case "Image":
      return renderImage(
        nodeId,
        node.props as Partial<ImageProps>,
        responsive
      );

    case "Page":
      // Page should only be ROOT, skip if encountered as child
      console.warn("[craft-renderer] Page node found as non-ROOT, skipping");
      return "";

    default:
      console.warn(`[craft-renderer] Unsupported component type: ${componentType}`);
      return `<!-- Unsupported: ${componentType} -->`;
  }
}

/**
 * Build complete HTML document
 */
function buildHtmlDocument(
  bodyContent: string,
  pageProps: Partial<PageProps>,
  options: RenderOptions
): string {
  const bodyStyles = getPageBodyStyles(pageProps);
  const tailwindScript = options.includeTailwind ? getTailwindScript(options) : "";
  const fontsLink = options.fonts ? getGoogleFontsLink(options.fonts) : "";
  const fontStyles = options.fonts ? getFontStyles(options.fonts) : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(options.title || "Landing Page")}</title>
    ${options.description ? `<meta name="description" content="${escapeHtml(options.description)}">` : ""}
    ${tailwindScript}
    ${fontsLink}
    <style>
        * {
            box-sizing: border-box;
        }
        ${fontStyles}
        .craft-container {
            box-sizing: border-box;
        }
        .craft-text p {
            margin: 0;
        }
        .craft-button {
            cursor: pointer;
            text-decoration: none;
        }
        .craft-image {
            display: block;
        }
    </style>
</head>
<body style="${bodyStyles}">
    ${bodyContent}
</body>
</html>`;
}

/**
 * Get Tailwind CSS CDN script with config
 */
function getTailwindScript(options: RenderOptions): string {
  const colors = options.brandColors || {};
  const colorConfig: string[] = [];

  if (colors.primary) {
    colorConfig.push(`primary: '${colors.primary}'`);
  }
  if (colors.secondary) {
    colorConfig.push(`secondary: '${colors.secondary}'`);
  }
  if (colors.accent) {
    colorConfig.push(`accent: '${colors.accent}'`);
  }

  const configScript =
    colorConfig.length > 0
      ? `
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: {
                        ${colorConfig.join(",\n                        ")}
                    }
                }
            }
        }
    </script>`
      : "";

  return `<script src="https://cdn.tailwindcss.com"></script>${configScript}`;
}

/**
 * Get Google Fonts link
 */
function getGoogleFontsLink(fonts: string[]): string {
  if (!fonts || fonts.length === 0) {
    return "";
  }

  const families = fonts
    .map((font) => {
      const encoded = font.replace(/ /g, "+");
      return `family=${encoded}:wght@400;500;600;700`;
    })
    .join("&");

  return `<link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?${families}&display=swap" rel="stylesheet">`;
}

/**
 * Get font family CSS
 */
function getFontStyles(fonts: string[]): string {
  if (!fonts || fonts.length === 0) {
    return "";
  }

  const styles = fonts.map((font, index) => {
    const className = index === 0 ? "font-heading" : "font-body";
    return `.${className} { font-family: '${font}', sans-serif; }`;
  });

  // Set body font to first font
  styles.unshift(`body { font-family: '${fonts[0]}', sans-serif; }`);

  return styles.join("\n        ");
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
 * Extract fonts used in CraftJSON
 */
export function extractFontsFromCraftJson(craftJson: CraftJSON): string[] {
  const fonts = new Set<string>();

  for (const [key, value] of Object.entries(craftJson)) {
    if (key === "version" || typeof value === "number") {
      continue;
    }

    const node = value as SerializedNode;
    const props = node.props as Record<string, unknown>;

    // Check for fontFamily in props
    if (props.fontFamily && typeof props.fontFamily === "string") {
      fonts.add(props.fontFamily);
    }

    // Check for fonts in textStyles
    if (props.textStyles && Array.isArray(props.textStyles)) {
      for (const para of props.textStyles) {
        if (para.children) {
          for (const child of para.children) {
            if (child.fontFamily) {
              fonts.add(child.fontFamily);
            }
          }
        }
      }
    }
  }

  return Array.from(fonts);
}

/**
 * Extract brand colors from CraftJSON (from Page background, button colors, etc.)
 */
export function extractColorsFromCraftJson(craftJson: CraftJSON): {
  primary?: string;
  secondary?: string;
  accent?: string;
} {
  const colors: Record<string, number> = {};

  for (const [key, value] of Object.entries(craftJson)) {
    if (key === "version" || typeof value === "number") {
      continue;
    }

    const node = value as SerializedNode;
    const props = node.props as Record<string, unknown>;

    // Collect button background colors
    if (node.type.resolvedName === "Button" && props.backgroundColor) {
      const color = props.backgroundColor as { r: number; g: number; b: number; a: number };
      const hex = rgbaToHex(color);
      colors[hex] = (colors[hex] || 0) + 1;
    }
  }

  // Sort by frequency
  const sorted = Object.entries(colors).sort((a, b) => b[1] - a[1]);

  return {
    primary: sorted[0]?.[0],
    secondary: sorted[1]?.[0],
    accent: sorted[2]?.[0],
  };
}
