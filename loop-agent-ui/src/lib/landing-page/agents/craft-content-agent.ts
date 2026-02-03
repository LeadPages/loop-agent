/**
 * CraftContent Agent - Generates text content in Slate format.
 * This agent creates headlines, body text, and button labels for the page.
 */

import { sdkPrompt, extractJsonFromText } from "../sdk-client";
import { CRAFT_JSON_CONTENT_SPEC } from "../prompts/craft-json-spec";
import type { DesignTokens, BrandKit } from "../schemas";
import type { NodeMapEntry } from "./craft-layout-agent";
import type { SlateDescendant, RGBA } from "../schemas-craft";

/**
 * Content for a single node
 */
export interface NodeContent {
  nodeId: string;
  componentType: "Text" | "Button" | "Image";
  content: TextNodeContent | ButtonNodeContent | ImageNodeContent;
}

export interface TextNodeContent {
  textStyles: SlateDescendant[];
  textAlign?: "left" | "center" | "right";
}

export interface ButtonNodeContent {
  text: string;
  clickEvent?: {
    eventType: "nolink" | "EXTERNAL_LINK" | "SECTION_LINK";
    eventData: null | { url?: string; newTab?: boolean };
  };
}

export interface ImageNodeContent {
  src: string;
  alt: string;
}

/**
 * Content agent output
 */
export interface ContentAgentOutput {
  contents: NodeContent[];
}

/**
 * Content agent system prompt
 */
export const CRAFT_CONTENT_AGENT_PROMPT = `You are a CraftJSON Content Writer. Your job is to generate compelling text content for landing page nodes.

${CRAFT_JSON_CONTENT_SPEC}

## Your Task

Given a nodeMap and page requirements, generate content for each node that needs it (Text, Button, Image nodes).

## Output Format

Return JSON with this structure:
\`\`\`json
{
  "contents": [
    {
      "nodeId": "uuid-here",
      "componentType": "Text",
      "content": {
        "textStyles": [
          {
            "type": "paragraph",
            "children": [
              {
                "text": "Your compelling headline here",
                "fontSize": "48px",
                "fontWeight": "700",
                "fontFamily": "Inter"
              }
            ]
          }
        ],
        "textAlign": "left"
      }
    },
    {
      "nodeId": "button-uuid",
      "componentType": "Button",
      "content": {
        "text": "Get Started",
        "clickEvent": {
          "eventType": "SECTION_LINK",
          "eventData": { "url": "#signup" }
        }
      }
    },
    {
      "nodeId": "image-uuid",
      "componentType": "Image",
      "content": {
        "src": "https://images.unsplash.com/photo-...",
        "alt": "Descriptive alt text"
      }
    }
  ]
}
\`\`\`

## Content Guidelines

### Headlines
- Be specific and benefit-focused
- Use power words that evoke emotion
- Keep main headlines under 10 words
- Avoid generic phrases like "Welcome to" or "The best"

### Body Text
- Focus on benefits, not features
- Use second person ("you", "your")
- Keep paragraphs short (2-3 sentences)
- Include social proof when relevant

### Button Text
- Use action verbs (Get, Start, Try, Join)
- Be specific about what happens
- Keep to 2-4 words
- Primary CTA should be clear and compelling

### Text Formatting
- Headlines: 48-72px, fontWeight 700
- Subheadlines: 20-24px, fontWeight 500
- Body: 16-18px, fontWeight 400
- Small text: 14px, fontWeight 400

## Important

1. Match the content to each node's role (from nodeMap)
2. Keep brand voice consistent
3. Use the brand name naturally
4. Generate relevant Unsplash URLs for images (use real URLs)
5. Write alt text that describes the image content`;

/**
 * Create content agent prompt
 */
export function createContentAgentPrompt(
  nodeMap: NodeMapEntry[],
  requirements: string,
  brandKit: BrandKit,
  designTokens: DesignTokens
): string {
  // Filter to only content-needing nodes
  const contentNodes = nodeMap.filter(
    (n) => ["Text", "Button", "Image"].includes(n.componentType)
  );

  const nodesDescription = contentNodes
    .map(
      (n) =>
        `- ${n.nodeId}: ${n.componentType} (${n.role}) - ${n.contentHint || "no hint"}`
    )
    .join("\n");

  return `Generate content for these landing page nodes.

## Brand Information
- Name: ${brandKit.name}
- Tagline: ${brandKit.businessInfo?.tagline || "N/A"}
- Services: ${brandKit.businessInfo?.services?.join(", ") || "N/A"}
- Personality: ${brandKit.personalityTraits.join(", ")}

## Typography
- Heading font: ${designTokens.typography.headingFont}
- Body font: ${designTokens.typography.bodyFont}

## Page Requirements
${requirements}

## Nodes Needing Content
${nodesDescription}

Generate compelling, brand-appropriate content for each node. Use Slate format for text content.
For images, use relevant Unsplash URLs (real URLs that exist).`;
}

/**
 * Generate fallback content when LLM fails
 */
function generateFallbackContent(
  nodeMap: NodeMapEntry[],
  brandKit: BrandKit,
  designTokens: DesignTokens
): ContentAgentOutput {
  const contents: NodeContent[] = [];

  for (const node of nodeMap) {
    if (node.componentType === "Text") {
      let text = "";
      let fontSize = "16px";
      let fontWeight = "400";
      let textAlign: "left" | "center" | "right" = "left";

      // Determine content based on role
      switch (node.role) {
        case "logo":
          text = brandKit.name;
          fontSize = "20px";
          fontWeight = "700";
          break;
        case "hero-headline":
          text = brandKit.businessInfo?.tagline || `Welcome to ${brandKit.name}`;
          fontSize = "48px";
          fontWeight = "700";
          break;
        case "hero-subheadline":
          text = "Discover how we can help you achieve your goals with our innovative solutions.";
          fontSize = "20px";
          fontWeight = "400";
          break;
        case "section-heading":
          text = "Why Choose Us";
          fontSize = "36px";
          fontWeight = "700";
          textAlign = "center";
          break;
        case "feature-title":
          text = "Feature Title";
          fontSize = "24px";
          fontWeight = "600";
          break;
        case "feature-description":
          text = "A brief description of this feature and how it benefits you.";
          fontSize = "16px";
          fontWeight = "400";
          break;
        case "cta-headline":
          text = "Ready to Get Started?";
          fontSize = "36px";
          fontWeight = "700";
          textAlign = "center";
          break;
        case "footer-text":
          text = `© ${new Date().getFullYear()} ${brandKit.name}. All rights reserved.`;
          fontSize = "14px";
          fontWeight = "400";
          textAlign = "center";
          break;
        default:
          text = "Content placeholder";
      }

      contents.push({
        nodeId: node.nodeId,
        componentType: "Text",
        content: {
          textStyles: [
            {
              type: "paragraph",
              children: [
                {
                  text,
                  fontSize,
                  fontWeight,
                  fontFamily: node.styleHint?.includes("heading")
                    ? designTokens.typography.headingFont
                    : designTokens.typography.bodyFont,
                },
              ],
            },
          ],
          textAlign,
        },
      });
    } else if (node.componentType === "Button") {
      let text = "Get Started";
      let eventType: "nolink" | "SECTION_LINK" = "SECTION_LINK";
      let url = "#signup";

      switch (node.role) {
        case "hero-cta":
          text = "Get Started";
          break;
        case "cta-button":
          text = "Start Free Trial";
          break;
        case "secondary-cta":
          text = "Learn More";
          break;
        default:
          text = "Click Here";
      }

      contents.push({
        nodeId: node.nodeId,
        componentType: "Button",
        content: {
          text,
          clickEvent: {
            eventType,
            eventData: { url },
          },
        },
      });
    } else if (node.componentType === "Image") {
      // Use relevant Unsplash images based on role
      let src = "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800";
      let alt = "Professional workspace";

      switch (node.role) {
        case "hero-image":
          src = "https://images.unsplash.com/photo-1551434678-e076c223a692?w=800";
          alt = "Team collaboration in modern office";
          break;
        case "feature-image":
          src = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600";
          alt = "Data analytics dashboard";
          break;
        case "testimonial-image":
          src = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200";
          alt = "Customer portrait";
          break;
        default:
          break;
      }

      contents.push({
        nodeId: node.nodeId,
        componentType: "Image",
        content: {
          src,
          alt,
        },
      });
    }
  }

  return { contents };
}

/**
 * Generate content for CraftJSON nodes
 */
export async function generateCraftContent(
  nodeMap: NodeMapEntry[],
  requirements: string,
  brandKit: BrandKit,
  designTokens: DesignTokens,
  model?: string
): Promise<ContentAgentOutput> {
  const userPrompt = createContentAgentPrompt(
    nodeMap,
    requirements,
    brandKit,
    designTokens
  );

  try {
    const response = await sdkPrompt(userPrompt, {
      systemPrompt: CRAFT_CONTENT_AGENT_PROMPT,
      model: model || "claude-sonnet-4-5-20250929",
      agentName: "content-agent",
    });

    const result = extractJsonFromText(response);

    if (!result || !result.contents || !Array.isArray(result.contents)) {
      console.warn("[craft-content-agent] Invalid response, using fallback content");
      return generateFallbackContent(nodeMap, brandKit, designTokens);
    }

    return {
      contents: result.contents as NodeContent[],
    };
  } catch (error) {
    console.error("[craft-content-agent] Error generating content:", error);
    return generateFallbackContent(nodeMap, brandKit, designTokens);
  }
}
