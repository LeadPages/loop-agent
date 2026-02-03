/**
 * Landing Page Generator Module
 *
 * This module provides multi-agent orchestration for generating landing pages
 * from unstructured text input. It extracts brand information, creates design
 * systems, plans content, and generates HTML.
 */

// Schema exports
export type {
  BrandKit,
  BrandKitResult,
  ColorPalette,
  Typography,
  Spacing,
  ImageryStyle,
  BusinessInfo,
  DesignTokens,
  ContentStructure,
  SectionContent,
  UtilityClasses,
  HTMLGenerationResult,
  GenerationResult,
  GenerationState,
  IndustryTemplate,
  ColorPaletteOption,
  TypographyOption,
  ImageNeeded,
} from "./schemas";

// Orchestrator exports
export {
  LandingPageOrchestrator,
  generateLandingPage,
  type OrchestratorOptions,
  type OrchestratorProgress,
} from "./orchestrator";

// Orchestrator V2 exports (with hero layout diversity)
export {
  LandingPageOrchestratorV2,
  generateLandingPageV2,
  type OrchestratorV2Options,
  type OrchestratorV2Progress,
} from "./orchestrator-v2";

// Orchestrator V3 exports (CraftJSON-native generation)
export {
  LandingPageOrchestratorV3,
  generateLandingPageV3,
  type OrchestratorV3Options,
  type OrchestratorV3Progress,
  type GenerationStateV3,
  type GenerationResultV3,
} from "./orchestrator-v3";

// Brand kit generator exports
export { generateBrandKit } from "./brand-kit-generator";

// Prompt exports (for advanced usage)
export { DESIGN_PRINCIPLES, getDesignPrinciples } from "./prompts/design-principles";
export { COMPOSITION_PATTERNS, getCompositionPatterns } from "./prompts/composition-patterns";
export { RESPONSIVE_GUIDELINES, getResponsiveGuidelines } from "./prompts/responsive-guidelines";
export {
  INDUSTRY_TEMPLATES,
  getTemplateForIndustry,
  generateNeutralScale,
  getDefaultTypographyScale,
  getDefaultSpacingScale,
  getSemanticColors,
} from "./prompts/industry-templates";
export {
  BRAND_KIT_GENERATOR_SYSTEM_PROMPT,
  BRAND_KIT_EXTRACTION_PROMPT,
  IMAGE_ANALYSIS_PROMPT,
  getBrandKitSystemPrompt,
  getBrandKitExtractionPrompt,
  getImageAnalysisPromptAddition,
} from "./prompts/brand-kit-generation";

// SDK client exports
export type { ImageInput, ContentBlock, TextContent, ImageContent } from "./sdk-client";

// CraftJSON schema exports
export type {
  CraftJSON,
  SerializedNode,
  ComponentType,
  PageProps,
  ContainerProps,
  TextProps,
  ButtonProps,
  ImageProps,
  RGBA,
  TRBLNumberCoords,
  SlateDescendant,
  SlateText,
  InteractionEvent,
  VisibilityState,
  Gradient,
  GradientStop,
} from "./schemas-craft";

export {
  DEFAULT_PAGE_PROPS,
  DEFAULT_CONTAINER_PROPS,
  DEFAULT_TEXT_PROPS,
  DEFAULT_BUTTON_PROPS,
  DEFAULT_IMAGE_PROPS,
  DEFAULT_VISIBILITY,
  rgba,
  uniformTRBL,
  vhTRBL,
  isCanvasType,
  VALID_COMPONENT_NAMES,
} from "./schemas-craft";

// CraftJSON renderer exports
export {
  renderCraftJsonToHtml,
  extractFontsFromCraftJson,
  extractColorsFromCraftJson,
  type RenderOptions,
} from "./craft-renderer";

// Agent exports (for advanced usage)
export {
  extractDesignTokens,
  createBrandAnalystPrompt,
  BRAND_ANALYST_SYSTEM_PROMPT,
} from "./agents/brand-analyst";
export {
  generateDesignSystem,
  generateDefaultUtilityClasses,
  createDesignSystemPrompt,
  DESIGN_SYSTEM_SYSTEM_PROMPT,
} from "./agents/design-system";
export {
  planContent,
  createContentPlannerPrompt,
  CONTENT_PLANNER_SYSTEM_PROMPT,
} from "./agents/content-planner";
export {
  generateHtml,
  createHtmlGeneratorPrompt,
  HTML_GENERATOR_SYSTEM_PROMPT,
} from "./agents/html-generator";

// V2 Agent exports (with hero layout diversity)
export {
  planContentV2,
  createContentPlannerV2Prompt,
  CONTENT_PLANNER_V2_SYSTEM_PROMPT,
} from "./agents/content-planner-v2";
export {
  generateHtmlV2,
  createHtmlGeneratorV2Prompt,
  HTML_GENERATOR_V2_SYSTEM_PROMPT,
} from "./agents/html-generator-v2";

// Hero layout patterns exports
export {
  HERO_LAYOUTS,
  LAYOUT_SELECTION_GUIDE,
  HERO_LAYOUT_PATTERNS_PROMPT,
  getHeroLayout,
  selectHeroLayout,
  type HeroLayout,
} from "./prompts/hero-layout-patterns";

// V3 Agent exports (CraftJSON-native)
export {
  generateCraftLayout,
  createLayoutAgentPrompt,
  CRAFT_LAYOUT_AGENT_PROMPT,
  type LayoutAgentOutput,
  type NodeMapEntry,
} from "./agents/craft-layout-agent";
export {
  generateCraftContent,
  createContentAgentPrompt,
  CRAFT_CONTENT_AGENT_PROMPT,
  type ContentAgentOutput,
  type NodeContent,
  type TextNodeContent,
  type ButtonNodeContent,
  type ImageNodeContent,
} from "./agents/craft-content-agent";
export {
  generateCraftDesign,
  createDesignAgentPrompt,
  CRAFT_DESIGN_AGENT_PROMPT,
  hexToRgba,
  type DesignAgentOutput,
  type NodeDesign,
} from "./agents/craft-design-agent";
export {
  mergeCraftJson,
  validateMergedStructure,
} from "./agents/craft-merge-agent";
export {
  validateCraftJson,
  fixCraftJson,
  validateAndFixCraftJson,
  CRAFT_VALIDATION_AGENT_PROMPT,
  type ValidationError,
  type ValidationResult,
} from "./agents/craft-validation-agent";

// CraftJSON prompt spec exports
export {
  CRAFT_JSON_SPEC,
  CRAFT_JSON_OVERVIEW,
  CRAFT_JSON_TYPES,
  CRAFT_JSON_PAGE_SPEC,
  CRAFT_JSON_CONTAINER_SPEC,
  CRAFT_JSON_TEXT_SPEC,
  CRAFT_JSON_BUTTON_SPEC,
  CRAFT_JSON_IMAGE_SPEC,
  CRAFT_JSON_BUILDING_PAGES,
  CRAFT_JSON_RESPONSIVE,
  CRAFT_JSON_VALIDATION,
  CRAFT_JSON_LAYOUT_SPEC,
  CRAFT_JSON_CONTENT_SPEC,
  CRAFT_JSON_DESIGN_SPEC,
} from "./prompts/craft-json-spec";

// Builder4 integration exports
export {
  Builder4Client,
  getBuilder4Client,
  savePageToBuilder4,
} from "../builder4";
