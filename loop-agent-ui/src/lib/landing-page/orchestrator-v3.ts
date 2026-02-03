/**
 * Orchestrator V3 - CraftJSON Native Implementation
 * Generates CraftJSON directly (not HTML→CraftJSON conversion).
 * Multi-agent coordination: Layout → Content/Design (parallel) → Merge → Validate → Render
 */

import type { BrandKit, DesignTokens } from "./schemas";
import type { CraftJSON } from "./schemas-craft";
import { extractDesignTokens } from "./agents/brand-analyst";
import {
  generateCraftLayout,
  type LayoutAgentOutput,
  type NodeMapEntry,
} from "./agents/craft-layout-agent";
import {
  generateCraftContent,
  type ContentAgentOutput,
} from "./agents/craft-content-agent";
import {
  generateCraftDesign,
  type DesignAgentOutput,
} from "./agents/craft-design-agent";
import { mergeCraftJson, validateMergedStructure } from "./agents/craft-merge-agent";
import {
  validateAndFixCraftJson,
  type ValidationResult,
} from "./agents/craft-validation-agent";
import {
  renderCraftJsonToHtml,
  extractFontsFromCraftJson,
} from "./craft-renderer";
import { validateAndReplaceImages } from "./image-validator";
import { logUsageSummary } from "./sdk-client";
import { savePageToBuilder4 } from "../builder4";

/**
 * V3 Generation states
 */
export type GenerationStateV3 =
  | "init"
  | "analyzing_brand"
  | "generating_layout"
  | "generating_content_design"
  | "merging"
  | "validating"
  | "rendering"
  | "saving_to_builder4"
  | "complete"
  | "error";

/**
 * V3 Orchestrator options
 */
export interface OrchestratorV3Options {
  brandKit: BrandKit;
  requirements: string;
  model?: string;
  maxValidationAttempts?: number;
  /** Save generated page to Builder4 (default: true) */
  saveToBuilder4?: boolean;
  /** Custom page name for Builder4 (defaults to brand name + "Landing Page") */
  builder4PageName?: string;
}

/**
 * V3 Progress event
 */
export interface OrchestratorV3Progress {
  state: GenerationStateV3;
  message: string;
  details?: Record<string, unknown>;
}

/**
 * V3 Generation result
 */
export interface GenerationResultV3 {
  craftJson: CraftJSON;
  html: string;
  sections: string[];
  nodeCount: number;
  /** Builder4 page ID (if saved) */
  builder4PageId?: string;
  /** Builder4 editor URL (if saved) */
  builder4EditorUrl?: string;
}

/**
 * LandingPageOrchestratorV3 - CraftJSON-native landing page generator
 */
export class LandingPageOrchestratorV3 {
  private brandKit: BrandKit;
  private requirements: string;
  private model: string;
  private maxValidationAttempts: number;
  private saveToBuilder4: boolean;
  private builder4PageName: string;

  // Generation state
  private state: GenerationStateV3 = "init";
  private designTokens: DesignTokens | null = null;
  private layoutOutput: LayoutAgentOutput | null = null;
  private contentOutput: ContentAgentOutput | null = null;
  private designOutput: DesignAgentOutput | null = null;
  private craftJson: CraftJSON | null = null;
  private html: string | null = null;
  private builder4PageId: string | null = null;
  private builder4EditorUrl: string | null = null;

  constructor(options: OrchestratorV3Options) {
    this.brandKit = options.brandKit;
    this.requirements = options.requirements;
    this.model = options.model || "claude-sonnet-4-5-20250929";
    this.maxValidationAttempts = options.maxValidationAttempts || 3;
    this.saveToBuilder4 = options.saveToBuilder4 !== false; // Default to true
    this.builder4PageName = options.builder4PageName || `${options.brandKit.name} Landing Page`;
  }

  /**
   * Execute complete CraftJSON generation workflow.
   * Yields progress updates for SSE streaming.
   */
  async *generate(): AsyncGenerator<OrchestratorV3Progress, GenerationResultV3, unknown> {
    try {
      // Step 1: Initialize
      yield {
        state: "init",
        message: "Starting CraftJSON-native landing page generation (V3)...",
      };

      // Step 2: Analyze brand kit
      yield {
        state: "analyzing_brand",
        message: "Analyzing brand kit and extracting design tokens...",
      };

      this.state = "analyzing_brand";
      this.designTokens = extractDesignTokens(this.brandKit);

      yield {
        state: "analyzing_brand",
        message: `Extracted design tokens: ${Object.keys(this.designTokens.colorPalette).length} colors`,
        details: {
          colors: Object.keys(this.designTokens.colorPalette).length,
          headingFont: this.designTokens.typography.headingFont,
          bodyFont: this.designTokens.typography.bodyFont,
          personality: this.designTokens.brandPersonality,
        },
      };

      // Step 3: Generate layout skeleton
      yield {
        state: "generating_layout",
        message: "Generating CraftJSON layout structure...",
      };

      this.state = "generating_layout";
      this.layoutOutput = await generateCraftLayout(
        this.requirements,
        this.designTokens,
        this.model
      );

      const nodeCount = Object.keys(this.layoutOutput.craftJson).filter(
        (k) => k !== "version"
      ).length;

      yield {
        state: "generating_layout",
        message: `Layout skeleton created with ${nodeCount} nodes, ${this.layoutOutput.nodeMap.length} content nodes mapped`,
        details: {
          totalNodes: nodeCount,
          contentNodes: this.layoutOutput.nodeMap.length,
          roles: [...new Set(this.layoutOutput.nodeMap.map((n) => n.role))],
        },
      };

      // Step 4: Generate content and design (parallel)
      // TODO: check if this is actually doing it in parallel
      yield {
        state: "generating_content_design",
        message: "Generating content and styling in parallel...",
      };

      this.state = "generating_content_design";

      const [contentOutput, designOutput] = await Promise.all([
        generateCraftContent(
          this.layoutOutput.nodeMap,
          this.requirements,
          this.brandKit,
          this.designTokens,
          this.model
        ),
        generateCraftDesign(
          this.layoutOutput.nodeMap,
          this.designTokens,
          this.model
        ),
      ]);

      this.contentOutput = contentOutput;
      this.designOutput = designOutput;

      yield {
        state: "generating_content_design",
        message: `Content generated for ${contentOutput.contents.length} nodes, design for ${designOutput.designs.length} nodes`,
        details: {
          contentNodes: contentOutput.contents.length,
          designNodes: designOutput.designs.length,
        },
      };

      // Step 5: Merge layout + content + design
      yield {
        state: "merging",
        message: "Merging layout, content, and design...",
      };

      this.state = "merging";
      const mergedJson = mergeCraftJson(
        this.layoutOutput.craftJson,
        this.contentOutput.contents,
        this.designOutput.designs
      );

      // Quick validation of merged structure
      const mergeErrors = validateMergedStructure(mergedJson);
      if (mergeErrors.length > 0) {
        console.warn("[orchestrator-v3] Merge validation warnings:", mergeErrors);
      }

      yield {
        state: "merging",
        message: `CraftJSON merged${mergeErrors.length > 0 ? ` (${mergeErrors.length} warnings)` : ""}`,
        details: {
          warnings: mergeErrors.length,
        },
      };

      // Step 6: Validate and fix CraftJSON
      yield {
        state: "validating",
        message: "Validating CraftJSON schema...",
      };

      this.state = "validating";
      const validationResult = await validateAndFixCraftJson(
        mergedJson,
        this.maxValidationAttempts,
        this.model
      );

      if (!validationResult.valid) {
        console.warn(
          "[orchestrator-v3] Validation completed with errors:",
          validationResult.errors
        );
      }

      this.craftJson = validationResult.craftJson;

      yield {
        state: "validating",
        message: validationResult.valid
          ? "CraftJSON validation passed"
          : `Validation completed with ${validationResult.errors.length} remaining issues`,
        details: {
          valid: validationResult.valid,
          errorCount: validationResult.errors.length,
        },
      };

      // Step 7: Render to HTML
      yield {
        state: "rendering",
        message: "Rendering CraftJSON to HTML...",
      };

      this.state = "rendering";

      // Extract fonts from CraftJSON for rendering
      const fonts = extractFontsFromCraftJson(this.craftJson);
      if (fonts.length === 0) {
        fonts.push(
          this.designTokens.typography.headingFont,
          this.designTokens.typography.bodyFont
        );
      }

      let renderedHtml = renderCraftJsonToHtml(this.craftJson, {
        includeTailwind: true,
        fonts: [...new Set(fonts)],
        brandColors: {
          primary: this.designTokens.colorPalette.primary,
          secondary: this.designTokens.colorPalette.secondary,
          accent: this.designTokens.colorPalette.accent,
        },
        title: `${this.brandKit.name} - ${this.brandKit.businessInfo?.tagline || "Landing Page"}`,
        description: this.brandKit.businessInfo?.tagline,
      });

      yield {
        state: "rendering",
        message: "Validating images...",
      };

      // Validate and replace broken image URLs
      this.html = await validateAndReplaceImages(renderedHtml);

      // Extract section types from layout
      const sections = this.extractSections();

      // Step 8: Save to Builder4 (if enabled)
      if (this.saveToBuilder4) {
        yield {
          state: "saving_to_builder4",
          message: "Saving page to Builder4...",
        };

        this.state = "saving_to_builder4";

        try {
          const builder4Result = await savePageToBuilder4(
            this.builder4PageName,
            this.craftJson
          );
          this.builder4PageId = builder4Result.pageId;
          this.builder4EditorUrl = builder4Result.editorUrl;

          yield {
            state: "saving_to_builder4",
            message: `Page saved to Builder4 with ID: ${this.builder4PageId}`,
            details: {
              pageId: this.builder4PageId,
              editorUrl: this.builder4EditorUrl,
            },
          };
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          console.warn(
            `[orchestrator-v3] Failed to save to Builder4: ${errorMessage}`
          );

          yield {
            state: "saving_to_builder4",
            message: `Warning: Failed to save to Builder4: ${errorMessage}`,
            details: { error: errorMessage },
          };
          // Continue without failing - page is still generated
        }
      }

      this.state = "complete";

      // Log usage summary
      logUsageSummary();

      yield {
        state: "complete",
        message: `CraftJSON landing page generation complete! ${nodeCount} nodes, ${this.html.length} characters HTML${this.builder4PageId ? ` (Builder4 ID: ${this.builder4PageId})` : ""}`,
        details: {
          nodeCount,
          htmlLength: this.html.length,
          sections,
          fonts: [...new Set(fonts)],
          builder4PageId: this.builder4PageId,
          builder4EditorUrl: this.builder4EditorUrl,
        },
      };

      return {
        craftJson: this.craftJson,
        html: this.html,
        sections,
        nodeCount,
        builder4PageId: this.builder4PageId || undefined,
        builder4EditorUrl: this.builder4EditorUrl || undefined,
      };
    } catch (error) {
      this.state = "error";
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      yield {
        state: "error",
        message: `Generation failed: ${errorMessage}`,
      };

      throw new Error(`CraftJSON landing page generation failed: ${errorMessage}`);
    }
  }

  /**
   * Extract section types from layout
   */
  private extractSections(): string[] {
    if (!this.layoutOutput) return [];

    const sections = new Set<string>();
    for (const entry of this.layoutOutput.nodeMap) {
      // Extract section type from role (e.g., "hero-headline" → "hero")
      const sectionMatch = entry.role.match(/^(\w+)-/);
      if (sectionMatch) {
        sections.add(sectionMatch[1]);
      } else if (entry.role.includes("section") || entry.role.includes("Section")) {
        sections.add(entry.role.replace(/[-_]?section/i, ""));
      }
    }
    return Array.from(sections).filter(Boolean);
  }

  /**
   * Get current state
   */
  getState(): GenerationStateV3 {
    return this.state;
  }

  /**
   * Get final CraftJSON
   */
  getCraftJson(): CraftJSON | null {
    return this.craftJson;
  }

  /**
   * Get final HTML
   */
  getHtml(): string | null {
    return this.html;
  }

  /**
   * Get design tokens
   */
  getDesignTokens(): DesignTokens | null {
    return this.designTokens;
  }

  /**
   * Get Builder4 page ID (if saved)
   */
  getBuilder4PageId(): string | null {
    return this.builder4PageId;
  }

  /**
   * Get Builder4 editor URL (if saved)
   */
  getBuilder4EditorUrl(): string | null {
    return this.builder4EditorUrl;
  }
}

/**
 * Generate a landing page from a brand kit and requirements using V3 orchestrator.
 * Convenience function that wraps the orchestrator.
 */
export async function generateLandingPageV3(
  brandKit: BrandKit,
  requirements: string,
  options?: {
    model?: string;
    saveToBuilder4?: boolean;
    builder4PageName?: string;
  }
): Promise<GenerationResultV3> {
  const orchestrator = new LandingPageOrchestratorV3({
    brandKit,
    requirements,
    model: options?.model,
    saveToBuilder4: options?.saveToBuilder4,
    builder4PageName: options?.builder4PageName,
  });

  let finalResult: GenerationResultV3 | null = null;

  for await (const progress of orchestrator.generate()) {
    if (progress.state === "complete") {
      // The generator returns the result
    }
  }

  const craftJson = orchestrator.getCraftJson();
  const html = orchestrator.getHtml();

  if (!craftJson || !html) {
    throw new Error("Generation failed: no output");
  }

  return {
    craftJson,
    html,
    sections: [],
    nodeCount: Object.keys(craftJson).filter((k) => k !== "version").length,
    builder4PageId: orchestrator.getBuilder4PageId() || undefined,
    builder4EditorUrl: orchestrator.getBuilder4EditorUrl() || undefined,
  };
}

