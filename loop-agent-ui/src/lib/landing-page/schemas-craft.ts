/**
 * CraftJSON Type Definitions for Builder4 (Leadpages Visual Page Builder)
 * Based on CraftJS serialization format, version 11.
 */

// =============================================================================
// Common Type Definitions
// =============================================================================

/**
 * RGBA color representation
 * r, g, b: 0-255
 * a: 0-1 (opacity)
 */
export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * TRBL (Top, Right, Bottom, Left) array for spacing and border radius
 */
export type TRBLNumberCoords = [number, number, number, number];

/**
 * Gradient stop for linear/radial gradients
 */
export interface GradientStop {
  position: number; // 0-1
  hexa: string; // Hex color with optional alpha: "#FF0000" or "#FF0000FF"
}

/**
 * Gradient definition
 */
export interface Gradient {
  type: "Linear" | "Radial";
  angle?: number; // 0-360 degrees (for Linear)
  stops: GradientStop[];
}

/**
 * Visibility state at each breakpoint
 */
export interface VisibilityState {
  desktop: boolean;
  tablet: boolean;
  mobile: boolean;
}

/**
 * Click/interaction event for links and buttons
 */
export interface InteractionEvent {
  eventType: "nolink" | "EXTERNAL_LINK" | "SECTION_LINK" | "EMAIL_LINK";
  eventData: null | {
    url?: string;
    newTab?: boolean;
    useNofollow?: boolean;
  };
}

// =============================================================================
// Slate.js Rich Text Format
// =============================================================================

/**
 * Slate text node with formatting
 */
export interface SlateText {
  text: string;

  // Formatting (all optional)
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontFamily?: string;
  fontSize?: string; // e.g., '48px'
  fontWeight?: string; // e.g., '700'
  fontStyle?: string; // 'normal' | 'italic'
  color?: RGBA;
  textTransform?: string; // 'none' | 'uppercase' | 'lowercase'
  letterSpacing?: number;
  textDecoration?: string; // 'underline' | 'line-through'

  // Link (optional)
  clickEvent?: InteractionEvent;
}

/**
 * Slate paragraph element
 */
export interface SlateDescendant {
  type: "paragraph";
  children: SlateText[];
}

// =============================================================================
// Component Types
// =============================================================================

/**
 * Valid CraftJS component type names
 */
export type ComponentType =
  | "Page"
  | "Container"
  | "Text"
  | "Button"
  | "Image"
  | "Video"
  | "Countdown"
  | "Form"
  | "FormTextField"
  | "FormEmailField"
  | "FormPhoneField"
  | "FormConsentField"
  | "FormDropdownField"
  | "FormSelectionField"
  | "FormSubmitButton";

// =============================================================================
// Component Props Interfaces
// =============================================================================

/**
 * Page component props (ROOT node only)
 * Note: Responsive overrides are in custom.detachablePropsState, not in props
 */
export interface PageProps {
  // Layout
  fillSpace: "yes" | "no";
  maxWidth: string; // e.g., '100%'
  height: string; // e.g., 'auto'
  gap: number; // Space between sections (pixels)

  // Spacing
  padding: TRBLNumberCoords;

  // Styling
  backgroundColor: RGBA;
  radius: number; // Border radius (usually 0)

  // Background image (optional)
  bgImage?: string | null;
  bgImageScale?: number; // 0-100
  bgImageOpacity?: number; // 0-100
  bgImageMode?: "fill" | "contain" | "cover";
  bgImagePosition?: string; // e.g., 'center center'
}

/**
 * Container component props
 */
export interface ContainerProps {
  // Layout (Flexbox)
  flexDirection: "row" | "column";
  alignItems: "flex-start" | "center" | "flex-end" | "stretch";
  justifyContent:
    | "flex-start"
    | "center"
    | "flex-end"
    | "space-between"
    | "space-around"
    | "space-evenly";
  gap: number; // Pixels between children
  flexWrap?: "nowrap" | "wrap" | "wrap-reverse";

  // Sizing
  width: string; // e.g., '100%'
  height: string; // e.g., 'auto'
  minWidth: number; // Pixels
  minHeight: number; // Pixels
  maxWidth: number; // Pixels (e.g., 1200)
  maxWidthUnit: "px" | "%";

  // Flex behavior
  fillSpace: "yes" | "no";
  flexBasis: string; // e.g., '100%', '50%', 'auto'
  flexGrow: number; // 0 or 1

  // Spacing
  padding: TRBLNumberCoords;
  margin: TRBLNumberCoords;

  // Styling
  backgroundColor?: RGBA;
  bgGradient?: Gradient;
  borderRadius: TRBLNumberCoords;
  borderWidth: number;
  borderColor?: RGBA;
  shadow: number; // 0-5 shadow intensity
  opacity: number; // 0-1
  overflow: "visible" | "hidden" | "scroll" | "auto";

  // Background image (optional)
  bgImage?: string | null;
  bgImageScale?: number;
  bgImageOpacity?: number;
  bgImageMode?: "fill" | "contain" | "cover";
  bgImagePosition?: string;

  // Positioning
  position: "relative" | "absolute" | "fixed" | "sticky";
  top?: string;
  left?: string;
  right?: string;
  bottom?: string;
  zIndex: number;

  // Visibility
  visibility: VisibilityState;
  // Note: Responsive overrides are in custom.detachablePropsState, not in props
}

/**
 * Text component props
 */
export interface TextProps {
  // Content (Slate format)
  textStyles: SlateDescendant[];

  // Typography
  textAlign: "left" | "center" | "right" | "justify";
  lineHeight: number; // e.g., 1.5

  // Sizing
  width: string;
  height: string;
  maxWidth: number;
  maxWidthUnit: "px" | "%";
  fillSpace: "yes" | "no";
  flexBasis: string;

  // Spacing
  padding: TRBLNumberCoords;
  margin: TRBLNumberCoords;

  // Styling
  backgroundColor?: RGBA;
  borderRadius: TRBLNumberCoords;
  shadow: number;
  opacity: number;

  // Global style integration
  appliedGlobalStyle: boolean;
  selectedStyleVariant?: string; // e.g., 'heading.h1', 'body.medium'

  // Visibility
  visibility: VisibilityState;
  // Note: Responsive overrides are in custom.detachablePropsState, not in props
}

/**
 * Button component props
 */
export interface ButtonProps {
  // Content
  text: string;

  // Button variants
  buttonSize: "small" | "medium" | "large";
  buttonVariant: "primary" | "secondary";
  buttonType: "square" | "rounded" | "pill";
  fillWidth: boolean;

  // Typography
  fontSize: string;
  fontFamily: string;
  fontWeight: string;
  fontStyle: string;
  textAlign: "left" | "center" | "right";
  letterSpacing: number;
  color: RGBA; // Text color

  // Styling
  backgroundColor: RGBA;
  padding: TRBLNumberCoords;
  margin: TRBLNumberCoords;
  borderRadius: TRBLNumberCoords;
  borderWidth: number;
  borderColor?: RGBA;

  // Hover states (optional)
  hoverBackgroundColor?: RGBA;
  hoverBorderColor?: RGBA;
  hoverTextColor?: RGBA;

  // Sizing
  width: string;
  height: string;
  minWidth: string;
  minHeight: string;
  fillSpace: "yes" | "no";
  flexBasis: string;

  // Positioning
  position: "relative" | "absolute" | "fixed" | "sticky";
  zIndex: number;

  // Interaction
  clickEvent: InteractionEvent;

  // Visibility
  visibility: VisibilityState;
  // Note: Responsive overrides are in custom.detachablePropsState, not in props
}

/**
 * Image component props
 */
export interface ImageProps {
  // Source
  src: string;
  alt: string;

  // Sizing
  width: string;
  height: string;
  minWidth: number;
  minHeight: number;
  maxWidth: number;
  maxWidthUnit: "px" | "%";

  // Display
  fitType: "cover" | "contain" | "fill" | "none" | "scale-down" | "tile";
  objectPosition: string; // e.g., 'center center', 'left top'
  opacity: number;

  // Spacing
  padding: TRBLNumberCoords;
  margin: TRBLNumberCoords;

  // Borders
  borderRadius: TRBLNumberCoords;
  borderWidth: number;
  borderColor?: RGBA;

  // Flex behavior
  fillSpace: "yes" | "no";
  flexBasis: string;
  flexGrow: number;

  // Positioning
  position: "relative" | "absolute" | "fixed" | "sticky";
  zIndex: number;

  // Interaction (for linked images)
  clickEvent?: InteractionEvent;

  // Visibility
  visibility: VisibilityState;
  // Note: Responsive overrides are in custom.detachablePropsState, not in props
}

// =============================================================================
// CraftJSON Core Structure
// =============================================================================

/**
 * Detachable props state for responsive overrides
 * Used in custom.detachablePropsState
 */
export interface DetachablePropsState {
  mobile?: Record<string, unknown>;
  tablet?: Record<string, unknown>;
}

/**
 * Custom metadata for nodes
 */
export interface NodeCustom {
  displayName: string;
  isLocked: boolean;
  detachablePropsState?: DetachablePropsState;
}

/**
 * Serialized node in CraftJSON format
 */
export interface SerializedNode {
  type: {
    resolvedName: ComponentType;
  };
  isCanvas: boolean; // true if node can contain children (Page, Container, Form)
  props: PageProps | ContainerProps | TextProps | ButtonProps | ImageProps | Record<string, unknown>;
  displayName: string; // Human-readable name
  custom: NodeCustom;
  hidden: boolean; // Visibility in editor
  nodes: string[]; // Array of child node IDs (order matters)
  linkedNodes: Record<string, string>; // Special linked nodes (used by Form)
  parent: string | undefined; // Parent node ID (undefined only for ROOT)
}

/**
 * Complete CraftJSON document
 */
export interface CraftJSON {
  version: number; // Schema version (currently 11)
  ROOT: SerializedNode; // Root page node (must have type "Page")
  [nodeId: string]: SerializedNode | number; // All other nodes by ID (version is number)
}

// =============================================================================
// Default Props
// =============================================================================

export const DEFAULT_PAGE_PROPS: PageProps = {
  fillSpace: "yes",
  padding: [0, 0, 0, 0],
  backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
  radius: 0,
  maxWidth: "100%",
  height: "auto",
  gap: 0,
};

export const DEFAULT_CONTAINER_PROPS: ContainerProps = {
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 16,
  width: "100%",
  height: "auto",
  minWidth: 0,
  minHeight: 100,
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

export const DEFAULT_TEXT_PROPS: TextProps = {
  textStyles: [{ type: "paragraph", children: [{ text: "" }] }],
  textAlign: "left",
  lineHeight: 1.5,
  width: "100%",
  height: "auto",
  maxWidth: 1200,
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
};

export const DEFAULT_BUTTON_PROPS: ButtonProps = {
  text: "Button",
  buttonSize: "medium",
  buttonVariant: "primary",
  buttonType: "rounded",
  fillWidth: false,
  fontSize: "16px",
  fontFamily: "Inter",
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
  minWidth: "64px",
  minHeight: "32px",
  fillSpace: "no",
  flexBasis: "auto",
  position: "relative",
  zIndex: 0,
  clickEvent: { eventType: "nolink", eventData: null },
  visibility: { desktop: true, tablet: true, mobile: true },
};

export const DEFAULT_IMAGE_PROPS: ImageProps = {
  src: "",
  alt: "",
  width: "100%",
  height: "auto",
  minWidth: 0,
  minHeight: 0,
  maxWidth: 1200,
  maxWidthUnit: "px",
  fitType: "cover",
  objectPosition: "center center",
  opacity: 1,
  padding: [0, 0, 0, 0],
  margin: [0, 0, 0, 0],
  borderRadius: [0, 0, 0, 0],
  borderWidth: 0,
  fillSpace: "yes",
  flexBasis: "100%",
  flexGrow: 0,
  position: "relative",
  zIndex: 0,
  visibility: { desktop: true, tablet: true, mobile: true },
};

/**
 * Default custom metadata with responsive overrides
 */
export const DEFAULT_NODE_CUSTOM: NodeCustom = {
  displayName: "",
  isLocked: false,
  detachablePropsState: {
    mobile: {},
    tablet: {},
  },
};

export const DEFAULT_VISIBILITY: VisibilityState = {
  desktop: true,
  tablet: true,
  mobile: true,
};

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Create an RGBA color object
 */
export function rgba(r: number, g: number, b: number, a: number = 1): RGBA {
  return { r, g, b, a };
}

/**
 * Create a TRBL array with uniform value
 */
export function uniformTRBL(value: number): TRBLNumberCoords {
  return [value, value, value, value];
}

/**
 * Create a TRBL array with vertical/horizontal values
 */
export function vhTRBL(vertical: number, horizontal: number): TRBLNumberCoords {
  return [vertical, horizontal, vertical, horizontal];
}

/**
 * Check if a component type can contain children (is a canvas)
 */
export function isCanvasType(type: ComponentType): boolean {
  return ["Page", "Container", "Form"].includes(type);
}

/**
 * Valid component type names list
 */
export const VALID_COMPONENT_NAMES: ComponentType[] = [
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
];
