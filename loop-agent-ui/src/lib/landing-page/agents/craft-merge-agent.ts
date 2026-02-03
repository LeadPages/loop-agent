/**
 * CraftMerge Agent - Deterministic merge of layout, content, and design.
 * This is a pure TypeScript function (no LLM) that combines outputs from other agents.
 */

import type { CraftJSON, SerializedNode, SlateDescendant } from "../schemas-craft";
import type { NodeMapEntry } from "./craft-layout-agent";
import type { NodeContent, TextNodeContent, ButtonNodeContent, ImageNodeContent } from "./craft-content-agent";
import type { NodeDesign } from "./craft-design-agent";

/**
 * Deep merge two objects, with source overriding target
 */
function deepMerge<T extends Record<string, unknown>>(target: T, source: Partial<T>): T {
  const result = { ...target };

  for (const key in source) {
    const sourceValue = source[key];
    const targetValue = target[key];

    if (sourceValue === undefined) {
      continue;
    }

    if (
      sourceValue !== null &&
      typeof sourceValue === "object" &&
      !Array.isArray(sourceValue) &&
      targetValue !== null &&
      typeof targetValue === "object" &&
      !Array.isArray(targetValue)
    ) {
      // Recursively merge objects
      result[key] = deepMerge(
        targetValue as Record<string, unknown>,
        sourceValue as Record<string, unknown>
      ) as T[Extract<keyof T, string>];
    } else {
      // Direct assignment for primitives and arrays
      result[key] = sourceValue as T[Extract<keyof T, string>];
    }
  }

  return result;
}

/**
 * Merge text content with existing textStyles, preserving formatting from design
 */
function mergeTextStyles(
  existingStyles: SlateDescendant[] | undefined,
  newStyles: SlateDescendant[] | undefined,
  designStyles: SlateDescendant[] | undefined
): SlateDescendant[] {
  // Start with design styles (formatting) or existing styles
  const baseStyles = designStyles || existingStyles || [
    { type: "paragraph", children: [{ text: "" }] },
  ];

  // If we have new content, merge the text while keeping formatting
  if (newStyles && newStyles.length > 0 && newStyles[0].children.length > 0) {
    const newText = newStyles[0].children[0].text;

    // Clone base styles and update text
    return baseStyles.map((para) => ({
      ...para,
      children: para.children.map((child, idx) => ({
        ...child,
        text: idx === 0 ? newText : child.text,
      })),
    }));
  }

  return baseStyles;
}

/**
 * Merge content into a node
 */
function applyContent(node: SerializedNode, content: NodeContent): SerializedNode {
  const props = { ...node.props } as Record<string, unknown>;

  switch (content.componentType) {
    case "Text": {
      const textContent = content.content as TextNodeContent;
      const existingStyles = props.textStyles as SlateDescendant[] | undefined;
      props.textStyles = mergeTextStyles(existingStyles, textContent.textStyles, undefined);
      if (textContent.textAlign) {
        props.textAlign = textContent.textAlign;
      }
      break;
    }
    case "Button": {
      const buttonContent = content.content as ButtonNodeContent;
      props.text = buttonContent.text;
      if (buttonContent.clickEvent) {
        props.clickEvent = buttonContent.clickEvent;
      }
      break;
    }
    case "Image": {
      const imageContent = content.content as ImageNodeContent;
      props.src = imageContent.src;
      props.alt = imageContent.alt;
      break;
    }
  }

  return { ...node, props };
}

/**
 * Apply design styling to a node
 * Handles responsive overrides by placing them in custom.detachablePropsState
 */
function applyDesign(node: SerializedNode, design: NodeDesign): SerializedNode {
  const props = node.props as Record<string, unknown>;
  const designProps = { ...design.design } as Record<string, unknown>;

  // Special handling for textStyles - merge formatting while preserving text
  if (design.componentType === "Text" && designProps.textStyles) {
    const existingStyles = props.textStyles as SlateDescendant[] | undefined;
    const designStyles = designProps.textStyles as SlateDescendant[] | undefined;

    // Extract text from existing styles
    const existingText =
      existingStyles?.[0]?.children?.[0]?.text || "";

    // Apply design formatting with existing text
    if (designStyles && designStyles.length > 0) {
      const mergedStyles = designStyles.map((para) => ({
        ...para,
        children: para.children.map((child, idx) => ({
          ...child,
          text: idx === 0 ? existingText : child.text,
        })),
      }));
      designProps.textStyles = mergedStyles;
    }
  }

  // Deep merge design props into existing props
  const mergedProps = deepMerge(props, designProps);

  // Handle responsive overrides - place in custom.detachablePropsState
  const custom = { ...node.custom };
  const detachablePropsState = custom.detachablePropsState
    ? { ...custom.detachablePropsState }
    : { mobile: {}, tablet: {} };

  if (design.mobileOverrides) {
    // Special handling for text mobile overrides - preserve text content
    if (design.componentType === "Text" && design.mobileOverrides.textStyles) {
      const existingStyles = props.textStyles as SlateDescendant[] | undefined;
      const existingText = existingStyles?.[0]?.children?.[0]?.text || "";
      const mobileStyles = design.mobileOverrides.textStyles as SlateDescendant[];
      if (mobileStyles && mobileStyles.length > 0) {
        design.mobileOverrides.textStyles = mobileStyles.map((para) => ({
          ...para,
          children: para.children.map((child, idx) => ({
            ...child,
            text: idx === 0 ? existingText : child.text,
          })),
        }));
      }
    }
    detachablePropsState.mobile = deepMerge(
      (detachablePropsState.mobile || {}) as Record<string, unknown>,
      design.mobileOverrides
    );
  }

  if (design.tabletOverrides) {
    detachablePropsState.tablet = deepMerge(
      (detachablePropsState.tablet || {}) as Record<string, unknown>,
      design.tabletOverrides
    );
  }

  custom.detachablePropsState = detachablePropsState;

  return { ...node, props: mergedProps, custom };
}

/**
 * Merge layout skeleton with content and design outputs.
 * This is a pure function with no LLM calls.
 */
export function mergeCraftJson(
  skeleton: CraftJSON,
  contents: NodeContent[],
  designs: NodeDesign[]
): CraftJSON {
  // Create content and design lookup maps
  const contentMap = new Map<string, NodeContent>();
  const designMap = new Map<string, NodeDesign>();

  for (const content of contents) {
    contentMap.set(content.nodeId, content);
  }

  for (const design of designs) {
    designMap.set(design.nodeId, design);
  }

  // Create new CraftJSON with merged nodes
  // Normalize ROOT's parent to undefined (LLM may generate null)
  const normalizedRoot = { ...skeleton.ROOT };
  if (normalizedRoot.parent === null) {
    normalizedRoot.parent = undefined;
  }

  const result: CraftJSON = {
    version: skeleton.version,
    ROOT: normalizedRoot,
  };

  // Process all nodes
  for (const [nodeId, nodeOrVersion] of Object.entries(skeleton)) {
    if (nodeId === "version") {
      continue; // Skip version key
    }

    if (typeof nodeOrVersion === "number") {
      continue; // Skip version number
    }

    let node = nodeOrVersion as SerializedNode;

    // Apply content if available
    const content = contentMap.get(nodeId);
    if (content) {
      node = applyContent(node, content);
    }

    // Apply design if available
    const design = designMap.get(nodeId);
    if (design) {
      node = applyDesign(node, design);
    }

    result[nodeId] = node;
  }

  return result;
}

/**
 * Validate merged CraftJSON structure
 */
export function validateMergedStructure(craftJson: CraftJSON): string[] {
  const errors: string[] = [];

  // Check version
  if (craftJson.version !== 11) {
    errors.push(`Invalid version: ${craftJson.version}, expected 11`);
  }

  // Check ROOT exists
  if (!craftJson.ROOT) {
    errors.push("Missing ROOT node");
    return errors;
  }

  // Check ROOT is Page type
  if (craftJson.ROOT.type.resolvedName !== "Page") {
    errors.push(`ROOT must be Page type, got ${craftJson.ROOT.type.resolvedName}`);
  }

  // Check ROOT parent is undefined or null (both are acceptable, null will be normalized)
  if (craftJson.ROOT.parent !== undefined && craftJson.ROOT.parent !== null) {
    errors.push("ROOT parent must be undefined or null");
  }

  // Collect all node IDs
  const nodeIds = new Set<string>();
  for (const key of Object.keys(craftJson)) {
    if (key !== "version" && typeof craftJson[key] !== "number") {
      nodeIds.add(key);
    }
  }

  // Validate each node
  for (const [nodeId, nodeOrVersion] of Object.entries(craftJson)) {
    if (nodeId === "version" || typeof nodeOrVersion === "number") {
      continue;
    }

    const node = nodeOrVersion as SerializedNode;

    // Check parent reference
    if (node.parent !== undefined && !nodeIds.has(node.parent)) {
      errors.push(`Node ${nodeId} has invalid parent: ${node.parent}`);
    }

    // Check children references
    for (const childId of node.nodes) {
      if (!nodeIds.has(childId)) {
        errors.push(`Node ${nodeId} has invalid child: ${childId}`);
      }
    }

    // Check isCanvas
    const isCanvasType = ["Page", "Container", "Form"].includes(
      node.type.resolvedName
    );
    if (isCanvasType && !node.isCanvas) {
      errors.push(`Node ${nodeId} (${node.type.resolvedName}) should have isCanvas: true`);
    }
    if (!isCanvasType && node.isCanvas) {
      errors.push(`Node ${nodeId} (${node.type.resolvedName}) should have isCanvas: false`);
    }
  }

  return errors;
}
