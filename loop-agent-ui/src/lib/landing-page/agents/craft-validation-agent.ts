/**
 * CraftValidation Agent - Validates CraftJSON schema and fixes errors.
 * Can use LLM to fix complex structural issues.
 */

import { sdkPrompt, extractJsonFromText } from "../sdk-client";
import { CRAFT_JSON_VALIDATION } from "../prompts/craft-json-spec";
import type {
  CraftJSON,
  SerializedNode,
  ComponentType,
  RGBA,
  TRBLNumberCoords,
  VALID_COMPONENT_NAMES,
} from "../schemas-craft";

/**
 * Validation error with context
 */
export interface ValidationError {
  rule: string;
  message: string;
  nodeId?: string;
  fixable: boolean;
}

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  craftJson: CraftJSON;
}

/**
 * Valid component names set for fast lookup
 */
const VALID_COMPONENTS = new Set<string>([
  "Page",
  "Container",
  "Text",
  "Button",
  "Image",
  "Video",
  "Countdown",
  "Form",
  "FormTextField",
  "FormEmailField",
  "FormPhoneField",
  "FormConsentField",
  "FormDropdownField",
  "FormSelectionField",
  "FormSubmitButton",
]);

/**
 * Components that can contain children
 */
const CANVAS_COMPONENTS = new Set<string>(["Page", "Container", "Form"]);

/**
 * Validate RGBA color object
 */
function isValidRGBA(color: unknown): color is RGBA {
  if (!color || typeof color !== "object") return false;
  const c = color as Record<string, unknown>;
  return (
    typeof c.r === "number" &&
    c.r >= 0 &&
    c.r <= 255 &&
    typeof c.g === "number" &&
    c.g >= 0 &&
    c.g <= 255 &&
    typeof c.b === "number" &&
    c.b >= 0 &&
    c.b <= 255 &&
    typeof c.a === "number" &&
    c.a >= 0 &&
    c.a <= 1
  );
}

/**
 * Validate TRBL array
 */
function isValidTRBL(arr: unknown): arr is TRBLNumberCoords {
  if (!Array.isArray(arr)) return false;
  if (arr.length !== 4) return false;
  return arr.every((n) => typeof n === "number" && n >= 0);
}

/**
 * Fix RGBA color if invalid
 */
function fixRGBA(color: unknown): RGBA {
  if (isValidRGBA(color)) return color;

  // If it's an object, try to extract values
  if (color && typeof color === "object") {
    const c = color as Record<string, unknown>;
    return {
      r: Math.max(0, Math.min(255, Math.round(Number(c.r) || 0))),
      g: Math.max(0, Math.min(255, Math.round(Number(c.g) || 0))),
      b: Math.max(0, Math.min(255, Math.round(Number(c.b) || 0))),
      a: Math.max(0, Math.min(1, Number(c.a) ?? 1)),
    };
  }

  // Default to black
  return { r: 0, g: 0, b: 0, a: 1 };
}

/**
 * Fix TRBL array if invalid
 */
function fixTRBL(arr: unknown): TRBLNumberCoords {
  if (isValidTRBL(arr)) return arr;

  // If it's an array, try to fix it
  if (Array.isArray(arr)) {
    const fixed: number[] = [];
    for (let i = 0; i < 4; i++) {
      const val = arr[i];
      fixed.push(typeof val === "number" && val >= 0 ? val : 0);
    }
    return fixed as TRBLNumberCoords;
  }

  // Default to zeros
  return [0, 0, 0, 0];
}

/**
 * Validate CraftJSON structure
 */
export function validateCraftJson(craftJson: CraftJSON): ValidationResult {
  const errors: ValidationError[] = [];

  // Rule 1: Version must be 11
  if (craftJson.version !== 11) {
    errors.push({
      rule: "version",
      message: `Version must be 11, got ${craftJson.version}`,
      fixable: true,
    });
  }

  // Rule 2: ROOT must exist and be a Page
  if (!craftJson.ROOT) {
    errors.push({
      rule: "root",
      message: "ROOT node is missing",
      fixable: false,
    });
    return { valid: false, errors, craftJson };
  }

  if (craftJson.ROOT.type?.resolvedName !== "Page") {
    errors.push({
      rule: "root",
      message: `ROOT must be Page type, got ${craftJson.ROOT.type?.resolvedName}`,
      nodeId: "ROOT",
      fixable: true,
    });
  }

  // ROOT parent must be undefined (or null, which we'll fix)
  if (craftJson.ROOT.parent !== undefined && craftJson.ROOT.parent !== null) {
    errors.push({
      rule: "root",
      message: "ROOT parent must be undefined",
      nodeId: "ROOT",
      fixable: true,
    });
  }

  if (!craftJson.ROOT.isCanvas) {
    errors.push({
      rule: "isCanvas",
      message: "ROOT (Page) must have isCanvas: true",
      nodeId: "ROOT",
      fixable: true,
    });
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

    // Check component type is valid
    if (!node.type?.resolvedName || !VALID_COMPONENTS.has(node.type.resolvedName)) {
      errors.push({
        rule: "componentType",
        message: `Invalid component type: ${node.type?.resolvedName}`,
        nodeId,
        fixable: false,
      });
      continue;
    }

    // Rule 3: Parent references must be valid
    if (nodeId !== "ROOT" && node.parent !== undefined && !nodeIds.has(node.parent)) {
      errors.push({
        rule: "parentRef",
        message: `Invalid parent reference: ${node.parent}`,
        nodeId,
        fixable: false,
      });
    }

    // Rule 4: Child node IDs must exist
    if (node.nodes && Array.isArray(node.nodes)) {
      for (const childId of node.nodes) {
        if (!nodeIds.has(childId)) {
          errors.push({
            rule: "childRef",
            message: `Invalid child reference: ${childId}`,
            nodeId,
            fixable: true, // Can be fixed by removing invalid child IDs
          });
        } else {
          // Rule 4b: Check parent-child bidirectional consistency
          const childNode = craftJson[childId] as SerializedNode;
          if (childNode && childNode.parent !== nodeId) {
            errors.push({
              rule: "parentChildMismatch",
              message: `Parent-child mismatch: ${nodeId} lists ${childId} as child, but ${childId}.parent is ${childNode.parent}`,
              nodeId,
              fixable: true,
            });
          }
        }
      }
    }

    // Rule 4c: ROOT children must be Container nodes (sections), not leaf nodes
    if (nodeId === "ROOT" && node.nodes && Array.isArray(node.nodes)) {
      for (const childId of node.nodes) {
        const childNode = craftJson[childId] as SerializedNode;
        if (childNode && childNode.type?.resolvedName !== "Container") {
          errors.push({
            rule: "rootChildType",
            message: `ROOT child ${childId} is ${childNode.type?.resolvedName}, but ROOT children must be Container (section) nodes`,
            nodeId,
            fixable: true,
          });
        }
      }
    }

    // Rule 5: isCanvas must match component type
    const shouldBeCanvas = CANVAS_COMPONENTS.has(node.type.resolvedName);
    if (shouldBeCanvas && !node.isCanvas) {
      errors.push({
        rule: "isCanvas",
        message: `${node.type.resolvedName} must have isCanvas: true`,
        nodeId,
        fixable: true,
      });
    }
    if (!shouldBeCanvas && node.isCanvas) {
      errors.push({
        rule: "isCanvas",
        message: `${node.type.resolvedName} must have isCanvas: false`,
        nodeId,
        fixable: true,
      });
    }

    // Rule 6: Validate RGBA colors in props
    const props = node.props as Record<string, unknown>;
    if (props) {
      const colorProps = [
        "backgroundColor",
        "color",
        "borderColor",
        "hoverBackgroundColor",
        "hoverTextColor",
        "hoverBorderColor",
      ];
      for (const prop of colorProps) {
        if (props[prop] !== undefined && !isValidRGBA(props[prop])) {
          errors.push({
            rule: "rgba",
            message: `Invalid RGBA in ${prop}`,
            nodeId,
            fixable: true,
          });
        }
      }

      // Check colors in textStyles
      if (props.textStyles && Array.isArray(props.textStyles)) {
        for (const para of props.textStyles) {
          if (para.children) {
            for (const child of para.children) {
              if (child.color && !isValidRGBA(child.color)) {
                errors.push({
                  rule: "rgba",
                  message: "Invalid RGBA in textStyles.color",
                  nodeId,
                  fixable: true,
                });
              }
            }
          }
        }
      }
    }

    // Rule 7: Validate TRBL arrays
    if (props) {
      const trblProps = ["padding", "margin", "borderRadius"];
      for (const prop of trblProps) {
        if (props[prop] !== undefined && !isValidTRBL(props[prop])) {
          errors.push({
            rule: "trbl",
            message: `Invalid TRBL array in ${prop}`,
            nodeId,
            fixable: true,
          });
        }
      }
    }

    // Rule 8: Required props (basic check)
    if (!props.visibility && nodeId !== "ROOT") {
      errors.push({
        rule: "requiredProps",
        message: "Missing visibility prop",
        nodeId,
        fixable: true,
      });
    }

    // Rule 9: Check for detachablePropsState in custom (responsive overrides)
    if (!node.custom?.detachablePropsState) {
      errors.push({
        rule: "requiredProps",
        message: "Missing custom.detachablePropsState for responsive overrides",
        nodeId,
        fixable: true,
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    craftJson,
  };
}

/**
 * Fix CraftJSON issues that can be auto-corrected
 */
export function fixCraftJson(craftJson: CraftJSON): CraftJSON {
  const fixed: CraftJSON = {
    version: 11, // Always set to 11
    ROOT: craftJson.ROOT,
  };

  // Collect all node IDs and find nodes that claim ROOT as parent
  const nodeIds = new Set<string>();
  const rootChildrenFromParentRef: string[] = [];

  for (const key of Object.keys(craftJson)) {
    if (key !== "version" && typeof craftJson[key] !== "number") {
      nodeIds.add(key);
      const node = craftJson[key] as SerializedNode;
      // Only add Container nodes that claim ROOT as parent
      if (node.parent === "ROOT" && node.type?.resolvedName === "Container") {
        rootChildrenFromParentRef.push(key);
      }
    }
  }

  for (const [nodeId, nodeOrVersion] of Object.entries(craftJson)) {
    if (nodeId === "version" || typeof nodeOrVersion === "number") {
      continue;
    }

    const node = { ...(nodeOrVersion as SerializedNode) };
    const props = { ...node.props } as Record<string, unknown>;

    // Fix ROOT-specific issues
    if (nodeId === "ROOT") {
      node.parent = undefined;
      node.isCanvas = true;
      if (node.type?.resolvedName !== "Page") {
        node.type = { resolvedName: "Page" };
      }

      // CRITICAL FIX: Rebuild ROOT.nodes based on which nodes claim ROOT as parent
      // This fixes parent-child mismatch issues
      if (rootChildrenFromParentRef.length > 0) {
        const currentRootNodes = node.nodes || [];
        const hasValidStructure = currentRootNodes.every(childId => {
          const childNode = craftJson[childId] as SerializedNode | undefined;
          return childNode && childNode.parent === "ROOT" && childNode.type?.resolvedName === "Container";
        });

        if (!hasValidStructure) {
          console.log("[craft-validation-agent] Rebuilding ROOT.nodes from parent references");
          console.log("  Original ROOT.nodes:", currentRootNodes);
          console.log("  Nodes claiming ROOT as parent:", rootChildrenFromParentRef);
          node.nodes = rootChildrenFromParentRef;
        }
      }
    }

    // Fix isCanvas based on component type
    const shouldBeCanvas = CANVAS_COMPONENTS.has(node.type.resolvedName);
    node.isCanvas = shouldBeCanvas;

    // Fix RGBA colors
    const colorProps = [
      "backgroundColor",
      "color",
      "borderColor",
      "hoverBackgroundColor",
      "hoverTextColor",
      "hoverBorderColor",
    ];
    for (const prop of colorProps) {
      if (props[prop] !== undefined) {
        props[prop] = fixRGBA(props[prop]);
      }
    }

    // Fix colors in textStyles
    if (props.textStyles && Array.isArray(props.textStyles)) {
      props.textStyles = props.textStyles.map((para: Record<string, unknown>) => ({
        ...para,
        children: (para.children as Array<Record<string, unknown>>)?.map((child) => ({
          ...child,
          color: child.color ? fixRGBA(child.color) : undefined,
        })),
      }));
    }

    // Fix TRBL arrays
    const trblProps = ["padding", "margin", "borderRadius"];
    for (const prop of trblProps) {
      if (props[prop] !== undefined) {
        props[prop] = fixTRBL(props[prop]);
      }
    }

    // Add missing required props
    if (!props.visibility && nodeId !== "ROOT") {
      props.visibility = { desktop: true, tablet: true, mobile: true };
    }

    // Ensure nodes array exists and filter out invalid children
    if (!node.nodes) {
      node.nodes = [];
    } else if (nodeId !== "ROOT") {
      // For non-ROOT nodes, rebuild nodes array based on what actually claims this node as parent
      const validChildren: string[] = [];
      for (const childId of node.nodes) {
        if (nodeIds.has(childId)) {
          const childNode = craftJson[childId] as SerializedNode;
          if (childNode && childNode.parent === nodeId) {
            validChildren.push(childId);
          }
        }
      }
      // If there's a mismatch, also look for orphaned nodes that claim this node as parent
      for (const potentialChildId of nodeIds) {
        if (potentialChildId === "ROOT" || potentialChildId === nodeId) continue;
        const potentialChild = craftJson[potentialChildId] as SerializedNode;
        if (potentialChild?.parent === nodeId && !validChildren.includes(potentialChildId)) {
          validChildren.push(potentialChildId);
        }
      }
      if (validChildren.length !== node.nodes.length || !node.nodes.every(id => validChildren.includes(id))) {
        node.nodes = validChildren;
      }
    }

    // Ensure linkedNodes exists
    if (!node.linkedNodes) {
      node.linkedNodes = {};
    }

    // Ensure custom exists with detachablePropsState
    if (!node.custom) {
      node.custom = {
        displayName: node.displayName || node.type.resolvedName,
        isLocked: false,
        detachablePropsState: { mobile: {}, tablet: {} },
      };
    } else if (!node.custom.detachablePropsState) {
      node.custom = {
        ...node.custom,
        detachablePropsState: { mobile: {}, tablet: {} },
      };
    }

    // Ensure hidden is boolean
    if (typeof node.hidden !== "boolean") {
      node.hidden = false;
    }

    node.props = props;
    fixed[nodeId] = node;
  }

  return fixed;
}

/**
 * Validation agent system prompt for LLM-based fixes
 */
export const CRAFT_VALIDATION_AGENT_PROMPT = `You are a CraftJSON Validator. Your job is to fix structural issues in CraftJSON that cannot be auto-corrected.

${CRAFT_JSON_VALIDATION}

## Your Task

Given a CraftJSON with validation errors, fix the issues and return valid CraftJSON.

## Output Format

Return the fixed CraftJSON wrapped in a code block:
\`\`\`json
{
  "version": 11,
  "ROOT": { ... },
  ...
}
\`\`\`

## Common Fixes

1. **Invalid parent references**: Update parent to point to existing node or ROOT
2. **Invalid child references**: Remove non-existent child IDs from nodes array
3. **Missing required props**: Add default values for missing props
4. **Orphaned nodes**: Connect to appropriate parent or remove

Be careful to maintain the tree structure and ensure all references are valid.`;

/**
 * Use LLM to fix complex structural issues
 */
async function llmFixCraftJson(
  craftJson: CraftJSON,
  errors: ValidationError[],
  model?: string
): Promise<CraftJSON> {
  const errorSummary = errors
    .filter((e) => !e.fixable)
    .map((e) => `- ${e.message}${e.nodeId ? ` (node: ${e.nodeId})` : ""}`)
    .join("\n");

  const prompt = `Fix these CraftJSON validation errors:

${errorSummary}

Current CraftJSON:
\`\`\`json
${JSON.stringify(craftJson, null, 2)}
\`\`\`

Return the fixed CraftJSON.`;

  try {
    const response = await sdkPrompt(prompt, {
      systemPrompt: CRAFT_VALIDATION_AGENT_PROMPT,
      model: model || "claude-sonnet-4-5-20250929",
      agentName: "validation-agent",
    });

    const result = extractJsonFromText(response);
    if (result && result.version && result.ROOT) {
      return result as CraftJSON;
    }
  } catch (error) {
    console.error("[craft-validation-agent] LLM fix failed:", error);
  }

  // Return original if LLM fix failed
  return craftJson;
}

/**
 * Validate and fix CraftJSON, with optional LLM assistance for complex issues
 */
export async function validateAndFixCraftJson(
  craftJson: CraftJSON,
  maxAttempts: number = 3,
  model?: string
): Promise<ValidationResult> {
  let current = craftJson;
  let attempt = 0;

  while (attempt < maxAttempts) {
    attempt++;

    // First, apply auto-fixes
    current = fixCraftJson(current);

    // Then validate
    const result = validateCraftJson(current);

    if (result.valid) {
      return { valid: true, errors: [], craftJson: current };
    }

    // Check if there are unfixable errors
    const unfixableErrors = result.errors.filter((e) => !e.fixable);

    if (unfixableErrors.length === 0) {
      // All remaining errors should be fixable, try again
      continue;
    }

    // Use LLM for complex fixes
    console.log(
      `[craft-validation-agent] Attempt ${attempt}: ${unfixableErrors.length} unfixable errors, trying LLM fix`
    );
    current = await llmFixCraftJson(current, unfixableErrors, model);
  }

  // Final validation
  current = fixCraftJson(current);
  return validateCraftJson(current);
}
