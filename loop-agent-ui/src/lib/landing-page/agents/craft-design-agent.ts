/**
 * CraftDesign Agent - Generates styling (colors, spacing, typography).
 * This agent creates visual properties for all nodes in the page.
 */

import { sdkPrompt, extractJsonFromText } from "../sdk-client";
import { CRAFT_JSON_DESIGN_SPEC } from "../prompts/craft-json-spec";
import type { DesignTokens } from "../schemas";
import type { NodeMapEntry } from "./craft-layout-agent";
import type {
  RGBA,
  TRBLNumberCoords,
  ContainerProps,
  TextProps,
  ButtonProps,
  ImageProps,
} from "../schemas-craft";

/**
 * Design properties for a single node
 * Note: mobileOverrides and tabletOverrides are separate from design props
 * and should be placed in custom.detachablePropsState by the merge agent
 */
export interface NodeDesign {
  nodeId: string;
  componentType: "Container" | "Text" | "Button" | "Image";
  design: Partial<ContainerProps | TextProps | ButtonProps | ImageProps>;
  mobileOverrides?: Record<string, unknown>;
  tabletOverrides?: Record<string, unknown>;
}

/**
 * Design agent output
 */
export interface DesignAgentOutput {
  designs: NodeDesign[];
}

/**
 * Design agent system prompt
 */
export const CRAFT_DESIGN_AGENT_PROMPT = `You are a CraftJSON Design Specialist. Your job is to generate visual styling properties for landing page nodes.

${CRAFT_JSON_DESIGN_SPEC}

## Your Task

Given a nodeMap and design tokens, generate styling for each node. Focus on:
- Colors (backgrounds, text, borders)
- Spacing (padding, margin, gap)
- Typography (font sizes, weights)
- Responsive overrides

## Output Format

Return JSON with this structure:
\`\`\`json
{
  "designs": [
    {
      "nodeId": "container-uuid",
      "componentType": "Container",
      "design": {
        "backgroundColor": { "r": 249, "g": 250, "b": 251, "a": 1 },
        "padding": [80, 40, 80, 40],
        "tablet": { "padding": [60, 30, 60, 30] },
        "mobile": { "padding": [40, 20, 40, 20] }
      }
    },
    {
      "nodeId": "text-uuid",
      "componentType": "Text",
      "design": {
        "textStyles": [
          {
            "type": "paragraph",
            "children": [
              {
                "text": "",
                "fontSize": "48px",
                "fontWeight": "700",
                "color": { "r": 17, "g": 24, "b": 39, "a": 1 }
              }
            ]
          }
        ],
        "mobile": {
          "textStyles": [
            {
              "type": "paragraph",
              "children": [{ "text": "", "fontSize": "32px", "fontWeight": "700" }]
            }
          ]
        }
      }
    },
    {
      "nodeId": "button-uuid",
      "componentType": "Button",
      "design": {
        "backgroundColor": { "r": 37, "g": 99, "b": 235, "a": 1 },
        "color": { "r": 255, "g": 255, "b": 255, "a": 1 },
        "hoverBackgroundColor": { "r": 29, "g": 78, "b": 216, "a": 1 },
        "padding": [16, 32, 16, 32],
        "borderRadius": [8, 8, 8, 8]
      }
    }
  ]
}
\`\`\`

## Design Principles

### Color Usage
- Use brand primary for CTAs and key elements
- Use brand secondary for accents
- Use neutrals for text and backgrounds
- Ensure sufficient contrast (4.5:1 for text)
- Alternate section backgrounds (white, light gray)

### Typography Hierarchy
- H1: 48-72px, weight 700-800
- H2: 36-48px, weight 600-700
- H3: 24-30px, weight 600
- Body: 16-18px, weight 400
- Small: 14px, weight 400

### Spacing
- Section padding: 80-120px vertical, 20-40px horizontal
- Content gap: 24-48px between major elements
- Card padding: 24-32px
- Button padding: 12-16px vertical, 24-32px horizontal

### Responsive
- Reduce heading sizes by ~30% on mobile
- Reduce padding by ~40% on mobile
- Stack layouts (row → column) on mobile

## Important

1. Only include styling properties (no content)
2. Use RGBA format for all colors
3. Use TRBL arrays for padding, margin, borderRadius
4. Include tablet and mobile overrides where needed
5. Match design to node's role/styleHint`;

/**
 * Convert hex color to RGBA
 */
export function hexToRgba(hex: string, alpha: number = 1): RGBA {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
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
 * Create design agent prompt
 */
export function createDesignAgentPrompt(
  nodeMap: NodeMapEntry[],
  designTokens: DesignTokens
): string {
  const nodesDescription = nodeMap
    .map(
      (n) =>
        `- ${n.nodeId}: ${n.componentType} (${n.role}) - ${n.styleHint || "no hint"}`
    )
    .join("\n");

  const colorPalette = Object.entries(designTokens.colorPalette)
    .map(([name, hex]) => `  - ${name}: ${hex}`)
    .join("\n");

  return `Generate styling for these landing page nodes.

## Design Tokens

### Colors
${colorPalette}

### Typography
- Heading font: ${designTokens.typography.headingFont}
- Body font: ${designTokens.typography.bodyFont}
- Heading weights: ${designTokens.typography.headingWeights.join(", ")}
- Body weights: ${designTokens.typography.bodyWeights.join(", ")}

### Brand Personality
${designTokens.brandPersonality.join(", ")}

## Nodes to Style
${nodesDescription}

Generate design properties for each node. Include responsive overrides (tablet, mobile) where appropriate.
Focus on creating a cohesive, professional design that matches the brand personality.`;
}

/**
 * Generate fallback design when LLM fails
 */
function generateFallbackDesign(
  nodeMap: NodeMapEntry[],
  designTokens: DesignTokens
): DesignAgentOutput {
  const designs: NodeDesign[] = [];
  const primary = hexToRgba(designTokens.colorPalette.primary);
  const secondary = hexToRgba(designTokens.colorPalette.secondary);
  const gray900 = { r: 17, g: 24, b: 39, a: 1 };
  const gray600 = { r: 75, g: 85, b: 99, a: 1 };
  const gray100 = { r: 243, g: 244, b: 246, a: 1 };
  const white = { r: 255, g: 255, b: 255, a: 1 };

  for (const node of nodeMap) {
    if (node.componentType === "Container") {
      let design: Partial<ContainerProps> = {};
      let mobileOverrides: Record<string, unknown> = {};
      let tabletOverrides: Record<string, unknown> = {};

      // Style based on role
      if (node.role.includes("section") || node.role.includes("Section")) {
        design = {
          padding: [80, 40, 80, 40] as TRBLNumberCoords,
        };
        tabletOverrides = { padding: [60, 30, 60, 30] as TRBLNumberCoords };
        mobileOverrides = { padding: [40, 20, 40, 20] as TRBLNumberCoords };

        // Alternate backgrounds
        if (node.role.includes("hero") || node.role.includes("cta")) {
          design.backgroundColor = gray100;
        }
        if (node.role.includes("cta")) {
          design.backgroundColor = gray900;
        }
      } else if (node.role.includes("card") || node.role.includes("feature")) {
        design = {
          backgroundColor: white,
          padding: [24, 24, 24, 24] as TRBLNumberCoords,
          borderRadius: [8, 8, 8, 8] as TRBLNumberCoords,
          shadow: 1,
        };
      }

      designs.push({
        nodeId: node.nodeId,
        componentType: "Container",
        design,
        mobileOverrides: Object.keys(mobileOverrides).length > 0 ? mobileOverrides : undefined,
        tabletOverrides: Object.keys(tabletOverrides).length > 0 ? tabletOverrides : undefined,
      });
    } else if (node.componentType === "Text") {
      let fontSize = "16px";
      let fontWeight = "400";
      let color = gray900;
      let mobileFontSize = "14px";

      switch (node.styleHint) {
        case "large bold heading":
        case "large heading":
          fontSize = "48px";
          fontWeight = "700";
          mobileFontSize = "32px";
          break;
        case "section heading":
          fontSize = "36px";
          fontWeight = "700";
          mobileFontSize = "28px";
          break;
        case "card heading":
          fontSize = "24px";
          fontWeight = "600";
          mobileFontSize = "20px";
          break;
        case "body text":
          fontSize = "18px";
          fontWeight = "400";
          color = gray600;
          mobileFontSize = "16px";
          break;
        case "small text":
          fontSize = "14px";
          fontWeight = "400";
          color = gray600;
          mobileFontSize = "12px";
          break;
        case "white heading":
          fontSize = "36px";
          fontWeight = "700";
          color = white;
          mobileFontSize = "28px";
          break;
        case "logo text":
          fontSize = "20px";
          fontWeight = "700";
          break;
      }

      const design: Partial<TextProps> = {
        textStyles: [
          {
            type: "paragraph",
            children: [
              {
                text: "",
                fontSize,
                fontWeight,
                fontFamily:
                  fontWeight === "700" || fontWeight === "600"
                    ? designTokens.typography.headingFont
                    : designTokens.typography.bodyFont,
                color,
              },
            ],
          },
        ],
      };

      const mobileOverrides: Record<string, unknown> = {
        textStyles: [
          {
            type: "paragraph",
            children: [
              {
                text: "",
                fontSize: mobileFontSize,
                fontWeight,
              },
            ],
          },
        ],
      };

      designs.push({
        nodeId: node.nodeId,
        componentType: "Text",
        design,
        mobileOverrides,
      });
    } else if (node.componentType === "Button") {
      const isPrimary = node.role.includes("primary") || node.role.includes("hero");
      const design: Partial<ButtonProps> = {
        backgroundColor: isPrimary ? primary : secondary,
        color: white,
        hoverBackgroundColor: isPrimary
          ? { ...primary, r: Math.max(0, primary.r - 20), g: Math.max(0, primary.g - 20), b: Math.max(0, primary.b - 20) }
          : { ...secondary, r: Math.max(0, secondary.r - 20), g: Math.max(0, secondary.g - 20), b: Math.max(0, secondary.b - 20) },
        padding: [16, 32, 16, 32] as TRBLNumberCoords,
        borderRadius: [8, 8, 8, 8] as TRBLNumberCoords,
        fontSize: "16px",
        fontWeight: "600",
        fontFamily: designTokens.typography.bodyFont,
      };

      designs.push({
        nodeId: node.nodeId,
        componentType: "Button",
        design,
        mobileOverrides: { fillWidth: true },
      });
    } else if (node.componentType === "Image") {
      const design: Partial<ImageProps> = {
        borderRadius: [8, 8, 8, 8] as TRBLNumberCoords,
        fitType: "cover",
      };

      designs.push({
        nodeId: node.nodeId,
        componentType: "Image",
        design,
        mobileOverrides: { maxWidth: 400 },
      });
    }
  }

  return { designs };
}

/**
 * Generate design properties for CraftJSON nodes
 */
export async function generateCraftDesign(
  nodeMap: NodeMapEntry[],
  designTokens: DesignTokens,
  model?: string
): Promise<DesignAgentOutput> {
  const userPrompt = createDesignAgentPrompt(nodeMap, designTokens);

  try {
    const response = await sdkPrompt(userPrompt, {
      systemPrompt: CRAFT_DESIGN_AGENT_PROMPT,
      model: model || "claude-sonnet-4-5-20250929",
      agentName: "design-agent",
    });

    const result = extractJsonFromText(response);

    if (!result || !result.designs || !Array.isArray(result.designs)) {
      console.warn("[craft-design-agent] Invalid response, using fallback design");
      return generateFallbackDesign(nodeMap, designTokens);
    }

    return {
      designs: result.designs as NodeDesign[],
    };
  } catch (error) {
    console.error("[craft-design-agent] Error generating design:", error);
    return generateFallbackDesign(nodeMap, designTokens);
  }
}
