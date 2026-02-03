/**
 * CraftLayout Agent - Generates skeleton CraftJSON structure with containers.
 * This agent creates the page layout without content or detailed styling.
 */

import { v4 as uuidv4 } from "uuid";
import { sdkPrompt, extractJsonFromText } from "../sdk-client";
import { CRAFT_JSON_LAYOUT_SPEC } from "../prompts/craft-json-spec";
import type { DesignTokens } from "../schemas";
import type {
  CraftJSON,
  SerializedNode,
  ContainerProps,
  PageProps,
  DEFAULT_PAGE_PROPS,
  DEFAULT_CONTAINER_PROPS,
} from "../schemas-craft";

/**
 * Node map entry - describes what content/styling each node needs
 */
export interface NodeMapEntry {
  nodeId: string;
  componentType: "Container" | "Text" | "Button" | "Image";
  role: string; // e.g., "hero-headline", "feature-card", "cta-button"
  parentId: string;
  contentHint?: string; // e.g., "main headline", "subheadline", "cta text"
  styleHint?: string; // e.g., "large heading", "body text", "primary button"
}

/**
 * Layout agent output
 */
export interface LayoutAgentOutput {
  craftJson: CraftJSON;
  nodeMap: NodeMapEntry[];
}

/**
 * Layout agent system prompt
 */
export const CRAFT_LAYOUT_AGENT_PROMPT = `You are a CraftJSON Layout Architect. Your job is to create the structural skeleton of a landing page in CraftJSON format.

${CRAFT_JSON_LAYOUT_SPEC}

## Your Task

Given page requirements, create:
1. A valid CraftJSON structure with Container hierarchy
2. A nodeMap describing what content each node needs

## Output Format

Return JSON with this structure:
\`\`\`json
{
  "craftJson": {
    "version": 11,
    "ROOT": { /* Page node */ },
    "node-id-1": { /* Container or leaf placeholder */ },
    ...
  },
  "nodeMap": [
    {
      "nodeId": "node-id",
      "componentType": "Text",
      "role": "hero-headline",
      "parentId": "hero-content",
      "contentHint": "main headline text",
      "styleHint": "large bold heading"
    },
    ...
  ]
}
\`\`\`

## CRITICAL HIERARCHY RULES (MUST FOLLOW)

**ROOT must have EXACTLY 4-6 direct children:**
- header-section (parent: ROOT)
- hero-section (parent: ROOT)
- features-section (parent: ROOT)
- cta-section (parent: ROOT) - ONLY ONE!
- footer-section (parent: ROOT)

**NEVER nest sections inside other content:**
- ❌ WRONG: feature-card containing cta-section or images
- ❌ WRONG: Multiple CTA sections
- ✅ CORRECT: feature-card contains ONLY: icon Text, title Text, description Text

**Feature cards must be SIMPLE:**
- 2-3 Text nodes only (icon/emoji, title, description)
- NO buttons inside feature cards
- NO images inside feature cards
- NO nested sections

## Layout Guidelines

1. **Section Pattern**: Every section needs:
   - Outer container (full width, background, parent: ROOT)
   - Inner container (maxWidth: 1200, centered)

2. **Hero Layouts**:
   - Two-column: flexDirection "row" with text + image containers
   - Centered: flexDirection "column" with alignItems "center"

3. **Feature Sections**:
   - Use flexDirection "row" with flexWrap "wrap" for grids
   - Each card is a Container with ONLY Text children (no buttons, no images)

4. **CTA Section** (exactly ONE):
   - Contains: headline Text, optional subheadline Text, button(s)
   - NO images, NO feature cards

5. **Responsive**:
   - Add mobile: { flexDirection: "column" } for row layouts
   - Add mobile padding overrides

## Node Types to Create

For leaf nodes (Text, Button, Image), create placeholder nodes with:
- \`type.resolvedName\` set to component type
- \`isCanvas: false\`
- Minimal props (content/styling added by other agents)
- Include in nodeMap for content agent

## Important Rules

1. Generate UUID v4 for all node IDs
2. Ensure all parent references are valid
3. Ensure all nodes[] entries exist
4. Page.isCanvas = true, Container.isCanvas = true
5. Text/Button/Image.isCanvas = false
6. Keep props minimal - design agent adds styling
7. ROOT.nodes should have EXACTLY 4-6 section IDs
8. NO duplicate sections (especially CTA)`;

/**
 * Create the layout agent prompt
 */
export function createLayoutAgentPrompt(
  requirements: string,
  designTokens: DesignTokens
): string {
  return `Create a CraftJSON layout skeleton for this landing page.

## Page Requirements
${requirements}

## Brand Context
- Primary color: ${designTokens.colorPalette.primary}
- Secondary color: ${designTokens.colorPalette.secondary}
- Heading font: ${designTokens.typography.headingFont}
- Body font: ${designTokens.typography.bodyFont}
- Brand personality: ${designTokens.brandPersonality.join(", ")}

## STRICT Section Structure (ROOT.nodes must have EXACTLY these 5 sections)
1. header-section (logo + nav)
2. hero-section (headline, subheadline, CTA buttons, optional image)
3. features-section (section title + 3 simple feature cards with ONLY text)
4. cta-section (ONE ONLY - headline + button, NO images)
5. footer-section (copyright text)

## CRITICAL RULES
- ROOT.nodes array must have EXACTLY 5 section IDs
- Each section's parent must be "ROOT"
- Feature cards contain ONLY Text nodes (icon, title, description) - NO buttons, NO images
- CTA section appears ONCE at position 4 - contains headline Text + Button
- DO NOT nest sections inside other sections
- DO NOT put buttons or images inside feature cards

Create the complete CraftJSON structure with nodeMap. Use UUID v4 for all node IDs.`;
}

/**
 * Generate a fallback layout structure when LLM fails
 */
function generateFallbackLayout(
  requirements: string,
  designTokens: DesignTokens
): LayoutAgentOutput {
  const nodeIds = {
    headerSection: uuidv4(),
    headerContent: uuidv4(),
    logo: uuidv4(),
    heroSection: uuidv4(),
    heroContent: uuidv4(),
    heroText: uuidv4(),
    headline: uuidv4(),
    subheadline: uuidv4(),
    ctaContainer: uuidv4(),
    primaryCta: uuidv4(),
    heroImage: uuidv4(),
    featuresSection: uuidv4(),
    featuresContent: uuidv4(),
    featuresHeading: uuidv4(),
    featuresGrid: uuidv4(),
    feature1: uuidv4(),
    feature1Title: uuidv4(),
    feature1Desc: uuidv4(),
    feature2: uuidv4(),
    feature2Title: uuidv4(),
    feature2Desc: uuidv4(),
    feature3: uuidv4(),
    feature3Title: uuidv4(),
    feature3Desc: uuidv4(),
    ctaSection: uuidv4(),
    ctaContent: uuidv4(),
    ctaHeadline: uuidv4(),
    ctaButton: uuidv4(),
    footerSection: uuidv4(),
    footerContent: uuidv4(),
    footerText: uuidv4(),
  };

  const baseContainerNode = (
    parentId: string,
    childIds: string[],
    propsOverride: Partial<ContainerProps> = {},
    mobileOverride: Record<string, unknown> = {},
    tabletOverride: Record<string, unknown> = {}
  ): SerializedNode => {
    const defaultProps: ContainerProps = {
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
      width: "100%",
      height: "auto",
      minWidth: 0,
      minHeight: 0,
      maxWidth: 1200,
      maxWidthUnit: "px",
      fillSpace: "yes",
      flexBasis: "100%",
      flexGrow: 0,
      padding: [40, 20, 40, 20],
      margin: [0, 0, 0, 0],
      borderRadius: [0, 0, 0, 0],
      borderWidth: 0,
      shadow: 0,
      opacity: 1,
      overflow: "visible",
      position: "relative",
      zIndex: 0,
      visibility: { desktop: true, tablet: true, mobile: true },
    };

    return {
      type: { resolvedName: "Container" },
      isCanvas: true,
      props: { ...defaultProps, ...propsOverride },
      displayName: "Container",
      custom: {
        displayName: "Container",
        isLocked: false,
        detachablePropsState: {
          mobile: mobileOverride,
          tablet: tabletOverride,
        },
      },
      hidden: false,
      nodes: childIds,
      linkedNodes: {},
      parent: parentId,
    };
  };

  const textNode = (parentId: string): SerializedNode => ({
    type: { resolvedName: "Text" },
    isCanvas: false,
    props: {
      textStyles: [{ type: "paragraph", children: [{ text: "" }] }],
      textAlign: "left",
      lineHeight: 1.5,
      width: "100%",
      height: "auto",
      maxWidth: 800,
      maxWidthUnit: "px",
      fillSpace: "yes",
      flexBasis: "100%",
      padding: [0, 0, 0, 0],
      margin: [0, 0, 0, 0],
      borderRadius: [0, 0, 0, 0],
      shadow: 0,
      opacity: 1,
      appliedGlobalStyle: false,
      visibility: { desktop: true, tablet: true, mobile: true },
    },
    displayName: "Text",
    custom: {
      displayName: "Text",
      isLocked: false,
      detachablePropsState: {
        mobile: {},
        tablet: {},
      },
    },
    hidden: false,
    nodes: [],
    linkedNodes: {},
    parent: parentId,
  });

  const buttonNode = (parentId: string): SerializedNode => ({
    type: { resolvedName: "Button" },
    isCanvas: false,
    props: {
      text: "Button",
      buttonSize: "medium",
      buttonVariant: "primary",
      buttonType: "rounded",
      fillWidth: false,
      fontSize: "16px",
      fontFamily: designTokens.typography.bodyFont,
      fontWeight: "600",
      fontStyle: "normal",
      textAlign: "center",
      letterSpacing: 0,
      color: { r: 255, g: 255, b: 255, a: 1 },
      backgroundColor: { r: 0, g: 0, b: 0, a: 1 },
      padding: [12, 24, 12, 24],
      margin: [0, 0, 0, 0],
      borderRadius: [8, 8, 8, 8],
      borderWidth: 0,
      width: "auto",
      height: "auto",
      minWidth: "120px",
      minHeight: "44px",
      fillSpace: "no",
      flexBasis: "auto",
      position: "relative",
      zIndex: 0,
      clickEvent: { eventType: "nolink", eventData: null },
      visibility: { desktop: true, tablet: true, mobile: true },
    },
    displayName: "Button",
    custom: {
      displayName: "Button",
      isLocked: false,
      detachablePropsState: {
        mobile: {},
        tablet: {},
      },
    },
    hidden: false,
    nodes: [],
    linkedNodes: {},
    parent: parentId,
  });

  const imageNode = (parentId: string): SerializedNode => ({
    type: { resolvedName: "Image" },
    isCanvas: false,
    props: {
      src: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800",
      alt: "Placeholder image",
      width: "100%",
      height: "auto",
      minWidth: 0,
      minHeight: 0,
      maxWidth: 600,
      maxWidthUnit: "px",
      fitType: "cover",
      objectPosition: "center center",
      opacity: 1,
      padding: [0, 0, 0, 0],
      margin: [0, 0, 0, 0],
      borderRadius: [8, 8, 8, 8],
      borderWidth: 0,
      fillSpace: "yes",
      flexBasis: "50%",
      flexGrow: 0,
      position: "relative",
      zIndex: 0,
      visibility: { desktop: true, tablet: true, mobile: true },
    },
    displayName: "Image",
    custom: {
      displayName: "Image",
      isLocked: false,
      detachablePropsState: {
        mobile: { flexBasis: "100%" },
        tablet: {},
      },
    },
    hidden: false,
    nodes: [],
    linkedNodes: {},
    parent: parentId,
  });

  const craftJson: CraftJSON = {
    version: 11,
    ROOT: {
      type: { resolvedName: "Page" },
      isCanvas: true,
      props: {
        fillSpace: "yes",
        padding: [0, 0, 0, 0],
        backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
        radius: 0,
        maxWidth: "100%",
        height: "auto",
        gap: 0,
      },
      displayName: "Page",
      custom: {
        displayName: "Page",
        isLocked: false,
        detachablePropsState: {
          mobile: {},
          tablet: {},
        },
      },
      hidden: false,
      nodes: [
        nodeIds.headerSection,
        nodeIds.heroSection,
        nodeIds.featuresSection,
        nodeIds.ctaSection,
        nodeIds.footerSection,
      ],
      linkedNodes: {},
      parent: undefined,
    },
    // Header
    [nodeIds.headerSection]: baseContainerNode(
      "ROOT",
      [nodeIds.headerContent],
      { padding: [16, 20, 16, 20], minHeight: 0 }
    ),
    [nodeIds.headerContent]: baseContainerNode(
      nodeIds.headerSection,
      [nodeIds.logo],
      { flexDirection: "row", justifyContent: "space-between", padding: [0, 0, 0, 0] }
    ),
    [nodeIds.logo]: textNode(nodeIds.headerContent),

    // Hero
    [nodeIds.heroSection]: baseContainerNode(
      "ROOT",
      [nodeIds.heroContent],
      { padding: [80, 20, 80, 20], backgroundColor: { r: 249, g: 250, b: 251, a: 1 } }
    ),
    [nodeIds.heroContent]: baseContainerNode(
      nodeIds.heroSection,
      [nodeIds.heroText, nodeIds.heroImage],
      {
        flexDirection: "row",
        alignItems: "center",
        gap: 48,
        padding: [0, 0, 0, 0],
      },
      { flexDirection: "column" } // mobile
    ),
    [nodeIds.heroText]: baseContainerNode(
      nodeIds.heroContent,
      [nodeIds.headline, nodeIds.subheadline, nodeIds.ctaContainer],
      { flexBasis: "50%", alignItems: "flex-start", gap: 24, padding: [0, 0, 0, 0] },
      { flexBasis: "100%" } // mobile
    ),
    [nodeIds.headline]: textNode(nodeIds.heroText),
    [nodeIds.subheadline]: textNode(nodeIds.heroText),
    [nodeIds.ctaContainer]: baseContainerNode(
      nodeIds.heroText,
      [nodeIds.primaryCta],
      { flexDirection: "row", gap: 16, padding: [0, 0, 0, 0], minHeight: 0 }
    ),
    [nodeIds.primaryCta]: buttonNode(nodeIds.ctaContainer),
    [nodeIds.heroImage]: imageNode(nodeIds.heroContent),

    // Features
    [nodeIds.featuresSection]: baseContainerNode(
      "ROOT",
      [nodeIds.featuresContent],
      { padding: [80, 20, 80, 20] }
    ),
    [nodeIds.featuresContent]: baseContainerNode(
      nodeIds.featuresSection,
      [nodeIds.featuresHeading, nodeIds.featuresGrid],
      { gap: 48, padding: [0, 0, 0, 0] }
    ),
    [nodeIds.featuresHeading]: textNode(nodeIds.featuresContent),
    [nodeIds.featuresGrid]: baseContainerNode(
      nodeIds.featuresContent,
      [nodeIds.feature1, nodeIds.feature2, nodeIds.feature3],
      { flexDirection: "row", gap: 32, padding: [0, 0, 0, 0] },
      { flexDirection: "column" } // mobile
    ),
    [nodeIds.feature1]: baseContainerNode(
      nodeIds.featuresGrid,
      [nodeIds.feature1Title, nodeIds.feature1Desc],
      { flexBasis: "30%", alignItems: "flex-start", gap: 12, padding: [24, 24, 24, 24], borderRadius: [8, 8, 8, 8] },
      { flexBasis: "100%" } // mobile
    ),
    [nodeIds.feature1Title]: textNode(nodeIds.feature1),
    [nodeIds.feature1Desc]: textNode(nodeIds.feature1),
    [nodeIds.feature2]: baseContainerNode(
      nodeIds.featuresGrid,
      [nodeIds.feature2Title, nodeIds.feature2Desc],
      { flexBasis: "30%", alignItems: "flex-start", gap: 12, padding: [24, 24, 24, 24], borderRadius: [8, 8, 8, 8] },
      { flexBasis: "100%" } // mobile
    ),
    [nodeIds.feature2Title]: textNode(nodeIds.feature2),
    [nodeIds.feature2Desc]: textNode(nodeIds.feature2),
    [nodeIds.feature3]: baseContainerNode(
      nodeIds.featuresGrid,
      [nodeIds.feature3Title, nodeIds.feature3Desc],
      { flexBasis: "30%", alignItems: "flex-start", gap: 12, padding: [24, 24, 24, 24], borderRadius: [8, 8, 8, 8] },
      { flexBasis: "100%" } // mobile
    ),
    [nodeIds.feature3Title]: textNode(nodeIds.feature3),
    [nodeIds.feature3Desc]: textNode(nodeIds.feature3),

    // CTA Section
    [nodeIds.ctaSection]: baseContainerNode(
      "ROOT",
      [nodeIds.ctaContent],
      { padding: [80, 20, 80, 20], backgroundColor: { r: 17, g: 24, b: 39, a: 1 } }
    ),
    [nodeIds.ctaContent]: baseContainerNode(
      nodeIds.ctaSection,
      [nodeIds.ctaHeadline, nodeIds.ctaButton],
      { gap: 32, padding: [0, 0, 0, 0] }
    ),
    [nodeIds.ctaHeadline]: textNode(nodeIds.ctaContent),
    [nodeIds.ctaButton]: buttonNode(nodeIds.ctaContent),

    // Footer
    [nodeIds.footerSection]: baseContainerNode(
      "ROOT",
      [nodeIds.footerContent],
      { padding: [40, 20, 40, 20], minHeight: 0 }
    ),
    [nodeIds.footerContent]: baseContainerNode(
      nodeIds.footerSection,
      [nodeIds.footerText],
      { padding: [0, 0, 0, 0] }
    ),
    [nodeIds.footerText]: textNode(nodeIds.footerContent),
  };

  const nodeMap: NodeMapEntry[] = [
    { nodeId: nodeIds.logo, componentType: "Text", role: "logo", parentId: nodeIds.headerContent, contentHint: "brand name/logo", styleHint: "logo text" },
    { nodeId: nodeIds.headline, componentType: "Text", role: "hero-headline", parentId: nodeIds.heroText, contentHint: "main headline", styleHint: "large bold heading" },
    { nodeId: nodeIds.subheadline, componentType: "Text", role: "hero-subheadline", parentId: nodeIds.heroText, contentHint: "supporting text", styleHint: "body text" },
    { nodeId: nodeIds.primaryCta, componentType: "Button", role: "hero-cta", parentId: nodeIds.ctaContainer, contentHint: "primary action", styleHint: "primary button" },
    { nodeId: nodeIds.heroImage, componentType: "Image", role: "hero-image", parentId: nodeIds.heroContent, contentHint: "hero visual", styleHint: "large image" },
    { nodeId: nodeIds.featuresHeading, componentType: "Text", role: "section-heading", parentId: nodeIds.featuresContent, contentHint: "features section title", styleHint: "section heading" },
    { nodeId: nodeIds.feature1Title, componentType: "Text", role: "feature-title", parentId: nodeIds.feature1, contentHint: "feature 1 title", styleHint: "card heading" },
    { nodeId: nodeIds.feature1Desc, componentType: "Text", role: "feature-description", parentId: nodeIds.feature1, contentHint: "feature 1 description", styleHint: "body text" },
    { nodeId: nodeIds.feature2Title, componentType: "Text", role: "feature-title", parentId: nodeIds.feature2, contentHint: "feature 2 title", styleHint: "card heading" },
    { nodeId: nodeIds.feature2Desc, componentType: "Text", role: "feature-description", parentId: nodeIds.feature2, contentHint: "feature 2 description", styleHint: "body text" },
    { nodeId: nodeIds.feature3Title, componentType: "Text", role: "feature-title", parentId: nodeIds.feature3, contentHint: "feature 3 title", styleHint: "card heading" },
    { nodeId: nodeIds.feature3Desc, componentType: "Text", role: "feature-description", parentId: nodeIds.feature3, contentHint: "feature 3 description", styleHint: "body text" },
    { nodeId: nodeIds.ctaHeadline, componentType: "Text", role: "cta-headline", parentId: nodeIds.ctaContent, contentHint: "call to action headline", styleHint: "white heading" },
    { nodeId: nodeIds.ctaButton, componentType: "Button", role: "cta-button", parentId: nodeIds.ctaContent, contentHint: "final cta", styleHint: "secondary button" },
    { nodeId: nodeIds.footerText, componentType: "Text", role: "footer-text", parentId: nodeIds.footerContent, contentHint: "copyright/footer", styleHint: "small text" },
  ];

  return { craftJson, nodeMap };
}

/**
 * Generate CraftJSON layout skeleton from requirements
 */
export async function generateCraftLayout(
  requirements: string,
  designTokens: DesignTokens,
  model?: string
): Promise<LayoutAgentOutput> {
  const userPrompt = createLayoutAgentPrompt(requirements, designTokens);

  try {
    const response = await sdkPrompt(userPrompt, {
      systemPrompt: CRAFT_LAYOUT_AGENT_PROMPT,
      model: model || "claude-sonnet-4-5-20250929",
      agentName: "layout-agent",
    });

    const result = extractJsonFromText(response);

    if (!result || !result.craftJson || !result.nodeMap) {
      console.warn("[craft-layout-agent] Invalid response, using fallback layout");
      return generateFallbackLayout(requirements, designTokens);
    }

    // Validate the structure before returning
    const craftJson = result.craftJson as CraftJSON;
    if (!craftJson.ROOT || !craftJson.ROOT.nodes || !Array.isArray(craftJson.ROOT.nodes)) {
      console.warn("[craft-layout-agent] Invalid ROOT structure, using fallback layout");
      return generateFallbackLayout(requirements, designTokens);
    }

    // Quick sanity check: ROOT.nodes should contain only Container nodes
    let hasInvalidRootChildren = false;
    for (const childId of craftJson.ROOT.nodes) {
      const child = craftJson[childId] as SerializedNode | undefined;
      if (!child || child.type?.resolvedName !== "Container") {
        console.warn(`[craft-layout-agent] ROOT child ${childId} is not a Container: ${child?.type?.resolvedName}`);
        hasInvalidRootChildren = true;
      }
    }

    if (hasInvalidRootChildren) {
      console.warn("[craft-layout-agent] ROOT has invalid children, using fallback layout");
      return generateFallbackLayout(requirements, designTokens);
    }

    return {
      craftJson,
      nodeMap: result.nodeMap as NodeMapEntry[],
    };
  } catch (error) {
    console.error("[craft-layout-agent] Error generating layout:", error);
    return generateFallbackLayout(requirements, designTokens);
  }
}
