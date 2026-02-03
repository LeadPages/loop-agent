/**
 * CraftJSON Specification Prompt - Complete documentation for LLM agents
 * This consolidates the CraftJSON structure, component props, and validation rules.
 */

export const CRAFT_JSON_OVERVIEW = `
## CraftJSON Overview

CraftJSON is the serialized format for Builder4 (Leadpages' visual page builder). It represents a tree of components as a **flat key-value structure** with explicit parent-child ID references.

### Core Structure
\`\`\`typescript
interface CraftJSON {
  version: number;  // Always 13
  ROOT: SerializedNode;  // Root page node
  [nodeId: string]: SerializedNode;  // All other nodes by UUID
}
\`\`\`

### Node Structure
Every node has this shape:
\`\`\`typescript
{
  type: { resolvedName: "Page" | "Container" | "Text" | "Button" | "Image" },
  isCanvas: boolean,  // true for Page, Container (can hold children)
  props: { /* component-specific */ },
  displayName: string,
  custom: { displayName: string, isLocked: false },
  hidden: false,
  nodes: string[],  // child node IDs (order matters)
  linkedNodes: {},
  parent: string | null  // null only for ROOT
}
\`\`\`

### Parent-Child Relationships
- Flat structure: all nodes at top level of JSON
- \`parent\`: points to parent's node ID
- \`nodes\`: array of child IDs in render order
`;

export const CRAFT_JSON_TYPES = `
## Common Types

### RGBA Color
\`\`\`typescript
{ r: 0-255, g: 0-255, b: 0-255, a: 0-1 }
\`\`\`

### TRBL Arrays (Top, Right, Bottom, Left)
\`\`\`typescript
[top, right, bottom, left]  // 4 numbers for padding, margin, borderRadius
\`\`\`

### Gradient
\`\`\`typescript
{
  type: "Linear" | "Radial",
  angle: 0-360,  // for Linear
  stops: [{ position: 0-1, hexa: "#FF0000" }]
}
\`\`\`

### Visibility State
\`\`\`typescript
{ desktop: true, tablet: true, mobile: true }
\`\`\`

### Click Event
\`\`\`typescript
// No link
{ eventType: "nolink", eventData: null }

// External URL
{ eventType: "EXTERNAL_LINK", eventData: { url: "https://...", newTab: true } }

// Anchor link
{ eventType: "SECTION_LINK", eventData: { url: "#features" } }
\`\`\`
`;

export const CRAFT_JSON_PAGE_SPEC = `
## Page Component (ROOT only)

The Page is always the ROOT node with \`parent: null\`.

\`\`\`typescript
{
  type: { resolvedName: "Page" },
  isCanvas: true,
  props: {
    fillSpace: "yes",
    maxWidth: "100%",
    height: "auto",
    gap: 0,  // space between children
    padding: [0, 0, 0, 0],
    backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
    radius: 0,
    breakpoint: "desktop",
    tablet: {},  // responsive overrides
    mobile: {}
  },
  displayName: "Page",
  custom: { displayName: "Page", isLocked: false },
  hidden: false,
  nodes: ["section-id-1", "section-id-2"],  // top-level sections
  linkedNodes: {},
  parent: null
}
\`\`\`
`;

export const CRAFT_JSON_CONTAINER_SPEC = `
## Container Component

Containers use flexbox for layout and can contain any components.

\`\`\`typescript
{
  type: { resolvedName: "Container" },
  isCanvas: true,
  props: {
    // Flexbox layout
    flexDirection: "row" | "column",
    alignItems: "flex-start" | "center" | "flex-end" | "stretch",
    justifyContent: "flex-start" | "center" | "flex-end" | "space-between",
    gap: 16,  // pixels between children

    // Sizing
    width: "100%",
    height: "auto",
    minWidth: 0,
    minHeight: 100,
    maxWidth: 1200,
    maxWidthUnit: "px",

    // Flex behavior
    fillSpace: "yes" | "no",
    flexBasis: "100%",
    flexGrow: 0,

    // Spacing
    padding: [40, 20, 40, 20],  // [top, right, bottom, left]
    margin: [0, 0, 0, 0],

    // Styling
    backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
    borderRadius: [0, 0, 0, 0],
    borderWidth: 0,
    borderColor: { r: 0, g: 0, b: 0, a: 1 },
    shadow: 0,  // 0-5
    opacity: 1,
    overflow: "visible",

    // Background image
    bgImage: null,
    bgImageMode: "cover",
    bgImagePosition: "center center",

    // Positioning
    position: "relative",
    zIndex: 0,

    // Visibility
    visibility: { desktop: true, tablet: true, mobile: true },

    // Responsive (REQUIRED)
    tablet: {},
    mobile: {}
  },
  displayName: "Container",
  custom: { displayName: "Container", isLocked: false },
  hidden: false,
  nodes: ["child-1", "child-2"],
  linkedNodes: {},
  parent: "ROOT"  // or parent container ID
}
\`\`\`

### Common Layout Patterns

**Section wrapper (full-width with max-width content):**
\`\`\`json
{
  "flexDirection": "column",
  "alignItems": "center",
  "padding": [80, 20, 80, 20],
  "maxWidth": 1200
}
\`\`\`

**Two-column layout:**
\`\`\`json
{
  "flexDirection": "row",
  "alignItems": "center",
  "gap": 48,
  "mobile": { "flexDirection": "column" }
}
\`\`\`

**Grid-like layout (3 cards):**
\`\`\`json
{
  "flexDirection": "row",
  "flexWrap": "wrap",
  "gap": 24
}
// Each card container: flexBasis: "30%", mobile: { flexBasis: "100%" }
\`\`\`
`;

export const CRAFT_JSON_TEXT_SPEC = `
## Text Component

Text content uses Slate.js format for rich text.

\`\`\`typescript
{
  type: { resolvedName: "Text" },
  isCanvas: false,  // Text cannot contain children
  props: {
    // Content (Slate format)
    textStyles: [
      {
        type: "paragraph",
        children: [
          {
            text: "Hello World",
            fontSize: "48px",
            fontWeight: "700",
            fontFamily: "Inter",
            color: { r: 0, g: 0, b: 0, a: 1 },
            letterSpacing: 0
          }
        ]
      }
    ],

    // Typography
    textAlign: "left" | "center" | "right",
    lineHeight: 1.5,

    // Sizing
    width: "100%",
    height: "auto",
    maxWidth: 800,
    maxWidthUnit: "px",
    fillSpace: "yes",
    flexBasis: "100%",

    // Spacing
    padding: [0, 0, 0, 0],
    margin: [0, 0, 0, 0],

    // Styling
    borderRadius: [0, 0, 0, 0],
    shadow: 0,
    opacity: 1,

    // Global style
    appliedGlobalStyle: false,

    // Visibility
    visibility: { desktop: true, tablet: true, mobile: true },

    // Responsive
    tablet: {},
    mobile: { textStyles: [/* smaller font */] }
  },
  displayName: "Text",
  custom: { displayName: "Text", isLocked: false },
  hidden: false,
  nodes: [],
  linkedNodes: {},
  parent: "container-id"
}
\`\`\`

### Slate Text Formatting Options
\`\`\`typescript
{
  text: string,
  bold?: boolean,
  italic?: boolean,
  underline?: boolean,
  fontFamily?: string,      // "Inter", "Playfair Display"
  fontSize?: string,        // "48px", "18px"
  fontWeight?: string,      // "400", "600", "700"
  color?: RGBA,
  textTransform?: string,   // "none", "uppercase"
  letterSpacing?: number,   // pixels
  textDecoration?: string,  // "underline", "line-through"
  clickEvent?: InteractionEvent  // for links within text
}
\`\`\`

### Typography Scale Reference
- Headings: 72px (h1), 60px, 48px, 36px, 30px, 24px
- Body: 20px (large), 18px (medium), 16px (base), 14px (small)
`;

export const CRAFT_JSON_BUTTON_SPEC = `
## Button Component

Buttons are interactive elements with click events.

\`\`\`typescript
{
  type: { resolvedName: "Button" },
  isCanvas: false,
  props: {
    // Content
    text: "Get Started",

    // Variants
    buttonSize: "small" | "medium" | "large",
    buttonVariant: "primary" | "secondary",
    buttonType: "square" | "rounded" | "pill",
    fillWidth: false,

    // Typography
    fontSize: "16px",
    fontFamily: "Inter",
    fontWeight: "600",
    fontStyle: "normal",
    textAlign: "center",
    letterSpacing: 0,
    color: { r: 255, g: 255, b: 255, a: 1 },  // text color

    // Styling
    backgroundColor: { r: 37, g: 99, b: 235, a: 1 },  // blue-600
    padding: [16, 32, 16, 32],  // generous padding
    margin: [0, 0, 0, 0],
    borderRadius: [8, 8, 8, 8],
    borderWidth: 0,

    // Hover states
    hoverBackgroundColor: { r: 29, g: 78, b: 216, a: 1 },

    // Sizing
    width: "auto",
    height: "auto",
    minWidth: "120px",
    minHeight: "44px",  // touch-friendly
    fillSpace: "no",
    flexBasis: "auto",

    // Positioning
    position: "relative",
    zIndex: 0,

    // Interaction
    clickEvent: {
      eventType: "EXTERNAL_LINK",
      eventData: { url: "https://example.com", newTab: false }
    },

    // Visibility
    visibility: { desktop: true, tablet: true, mobile: true },

    // Responsive
    tablet: {},
    mobile: { fillWidth: true }
  },
  displayName: "Button",
  custom: { displayName: "Button", isLocked: false },
  hidden: false,
  nodes: [],
  linkedNodes: {},
  parent: "container-id"
}
\`\`\`
`;

export const CRAFT_JSON_IMAGE_SPEC = `
## Image Component

Images display visual content with responsive sizing.

\`\`\`typescript
{
  type: { resolvedName: "Image" },
  isCanvas: false,
  props: {
    // Source
    src: "https://images.unsplash.com/...",
    alt: "Descriptive alt text",

    // Sizing
    width: "100%",
    height: "auto",  // or specific like "400px"
    minWidth: 0,
    minHeight: 0,
    maxWidth: 600,
    maxWidthUnit: "px",

    // Display
    fitType: "cover" | "contain" | "fill",
    objectPosition: "center center",
    opacity: 1,

    // Spacing
    padding: [0, 0, 0, 0],
    margin: [0, 0, 0, 0],

    // Borders
    borderRadius: [8, 8, 8, 8],
    borderWidth: 0,

    // Flex behavior
    fillSpace: "yes",
    flexBasis: "50%",  // for two-column layouts
    flexGrow: 0,

    // Positioning
    position: "relative",
    zIndex: 0,

    // Link (optional)
    clickEvent: { eventType: "nolink", eventData: null },

    // Visibility
    visibility: { desktop: true, tablet: true, mobile: true },

    // Responsive
    tablet: {},
    mobile: { flexBasis: "100%", maxWidth: 400 }
  },
  displayName: "Image",
  custom: { displayName: "Image", isLocked: false },
  hidden: false,
  nodes: [],
  linkedNodes: {},
  parent: "container-id"
}
\`\`\`
`;

export const CRAFT_JSON_BUILDING_PAGES = `
## Building Pages

### CRITICAL: Page Hierarchy Rules

**ROOT should have EXACTLY 4-6 direct children (top-level sections):**
1. header-section
2. hero-section
3. features-section (or similar)
4. cta-section (ONLY ONE!)
5. footer-section

**NEVER nest sections inside sections.** For example:
- ❌ WRONG: feature-card containing a cta-section
- ❌ WRONG: hero-section containing another hero-section
- ✅ CORRECT: feature-card containing only Text (title + description)

**Each major section appears EXACTLY ONCE:**
- ❌ WRONG: Multiple CTA sections
- ❌ WRONG: Multiple hero sections
- ✅ CORRECT: One hero, one features, one CTA, one footer

### Page Structure Pattern
\`\`\`
ROOT (Page) - has 4-6 direct children ONLY
├── header-section (Container) - parent: ROOT
├── hero-section (Container) - parent: ROOT
├── features-section (Container) - parent: ROOT
├── cta-section (Container) - parent: ROOT (ONLY ONE!)
└── footer-section (Container) - parent: ROOT
\`\`\`

### What Each Section Contains

**Feature Cards (inside features-grid) should ONLY contain:**
- Icon/emoji (Text)
- Title (Text)
- Description (Text)
- ❌ NEVER: buttons, images, nested sections, CTAs

**CTA Section should contain:**
- Headline (Text)
- Subheadline (Text) - optional
- Button(s)
- ❌ NEVER: images, feature cards, nested sections

### Node ID Generation
Use UUID v4 format for all node IDs:
\`\`\`
"550e8400-e29b-41d4-a716-446655440000"
\`\`\`

### Section Wrapper Pattern
Every major section should have:
1. **Outer section container** - full width, background color, parent: ROOT
2. **Inner content container** - maxWidth constrained, centered

\`\`\`json
{
  "hero-section": {
    "type": { "resolvedName": "Container" },
    "props": {
      "width": "100%",
      "padding": [80, 20, 80, 20],
      "backgroundColor": { "r": 249, "g": 250, "b": 251, "a": 1 }
    },
    "nodes": ["hero-content"],
    "parent": "ROOT"
  },
  "hero-content": {
    "type": { "resolvedName": "Container" },
    "props": {
      "maxWidth": 1200,
      "flexDirection": "row",
      "alignItems": "center",
      "gap": 48
    },
    "nodes": ["hero-text", "hero-image"],
    "parent": "hero-section"
  }
}
\`\`\`
`;

export const CRAFT_JSON_RESPONSIVE = `
## Responsive Design

CraftJSON uses breakpoint-specific overrides in the \`tablet\` and \`mobile\` props.

### Breakpoints
- **Desktop**: default props (base)
- **Tablet**: \`tablet: {...}\` overrides
- **Mobile**: \`mobile: {...}\` overrides

### Common Responsive Patterns

**Stack columns on mobile:**
\`\`\`json
{
  "flexDirection": "row",
  "mobile": { "flexDirection": "column" }
}
\`\`\`

**Reduce padding on mobile:**
\`\`\`json
{
  "padding": [80, 40, 80, 40],
  "tablet": { "padding": [60, 30, 60, 30] },
  "mobile": { "padding": [40, 20, 40, 20] }
}
\`\`\`

**Smaller typography on mobile:**
\`\`\`json
{
  "textStyles": [{ "type": "paragraph", "children": [{ "text": "Heading", "fontSize": "48px" }] }],
  "mobile": {
    "textStyles": [{ "type": "paragraph", "children": [{ "text": "Heading", "fontSize": "32px" }] }]
  }
}
\`\`\`

**Full-width buttons on mobile:**
\`\`\`json
{
  "fillWidth": false,
  "mobile": { "fillWidth": true }
}
\`\`\`

**Hide elements on mobile:**
\`\`\`json
{
  "visibility": { "desktop": true, "tablet": true, "mobile": false }
}
\`\`\`
`;

export const CRAFT_JSON_VALIDATION = `
## Validation Rules

### Rule 1: Version
\`version\` must be exactly \`11\`

### Rule 2: ROOT Node
- \`ROOT\` key must exist
- \`type.resolvedName\` must be \`"Page"\`
- \`parent\` must be \`null\`
- \`isCanvas\` must be \`true\`

### Rule 3: Parent References
Every node's \`parent\` must:
- Point to an existing node ID, OR
- Be \`null\` (only for ROOT)

### Rule 4: Child References
Every ID in a node's \`nodes\` array must exist as a key in the CraftJSON

### Rule 5: isCanvas
- \`Page\` and \`Container\`: \`isCanvas: true\`
- \`Text\`, \`Button\`, \`Image\`: \`isCanvas: false\`

### Rule 6: RGBA Values
- \`r\`, \`g\`, \`b\`: integers 0-255
- \`a\`: number 0-1

### Rule 7: TRBL Arrays
- Must be exactly 4 numbers
- All non-negative

### Rule 8: Required Props
Each component type requires certain props:
- **Page**: fillSpace, padding, backgroundColor, tablet, mobile
- **Container**: flexDirection, padding, visibility, tablet, mobile
- **Text**: textStyles, textAlign, visibility, tablet, mobile
- **Button**: text, backgroundColor, color, clickEvent, visibility, tablet, mobile
- **Image**: src, alt, visibility, tablet, mobile
`;

/**
 * Complete CraftJSON specification for LLM prompts
 */
export const CRAFT_JSON_SPEC = `
${CRAFT_JSON_OVERVIEW}

${CRAFT_JSON_TYPES}

${CRAFT_JSON_PAGE_SPEC}

${CRAFT_JSON_CONTAINER_SPEC}

${CRAFT_JSON_TEXT_SPEC}

${CRAFT_JSON_BUTTON_SPEC}

${CRAFT_JSON_IMAGE_SPEC}

${CRAFT_JSON_BUILDING_PAGES}

${CRAFT_JSON_RESPONSIVE}

${CRAFT_JSON_VALIDATION}
`;

/**
 * Condensed spec for layout agent (structure focus)
 */
export const CRAFT_JSON_LAYOUT_SPEC = `
${CRAFT_JSON_OVERVIEW}

${CRAFT_JSON_PAGE_SPEC}

${CRAFT_JSON_CONTAINER_SPEC}

${CRAFT_JSON_BUILDING_PAGES}
`;

/**
 * Condensed spec for content agent (text focus)
 */
export const CRAFT_JSON_CONTENT_SPEC = `
${CRAFT_JSON_OVERVIEW}

${CRAFT_JSON_TEXT_SPEC}

${CRAFT_JSON_BUTTON_SPEC}
`;

/**
 * Condensed spec for design agent (styling focus)
 */
export const CRAFT_JSON_DESIGN_SPEC = `
${CRAFT_JSON_TYPES}

${CRAFT_JSON_CONTAINER_SPEC}

${CRAFT_JSON_TEXT_SPEC}

${CRAFT_JSON_BUTTON_SPEC}

${CRAFT_JSON_RESPONSIVE}
`;
