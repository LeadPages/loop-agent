/**
 * Builder4 API Client
 * Handles saving CraftJSON pages to the Builder4 backend
 */

import type { CraftJSON } from "../landing-page/schemas-craft";

// Environment configuration
const BUILDER4_API_URL =
  process.env.BUILDER4_API_URL || "https://stargate.docker/builder4";
const BUILDER4_OWNER_ID =
  process.env.BUILDER4_OWNER_ID || "gvBEFZLa4BFgg4sxLgQaPg";
const BUILDER4_GLOBAL_STYLE_ID =
  process.env.BUILDER4_GLOBAL_STYLE_ID || "eeeec81a-9578-4c34-a983-36ac66579c1d";

/**
 * LP Profile structure required for authentication
 */
interface LpProfile {
  accountId: number;
  accessId: string;
  email: string;
  policy: {
    groups: string[];
    role: number;
  };
  firstName: string;
  lastName: string;
  enabled: boolean;
  userUuid: string;
}

/**
 * Create page request body
 */
interface CreatePageRequest {
  name: string;
  craft_json: CraftJSON;
  global_style_id?: string;
  domain?: string;
  path?: string;
}

/**
 * Create page response
 */
interface CreatePageResponse {
  id: string;
  createdAt: string;
}

/**
 * Page response (full)
 */
interface PageResponse {
  id: string;
  ownerId: string;
  name: string;
  craftJson: CraftJSON;
  domain: string | null;
  path: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Default position anchors state for Button nodes
 */
const DEFAULT_POSITION_ANCHORS_STATE = {
  enableTop: false,
  enableRight: false,
  enableBottom: false,
  enableLeft: false,
  enabled: false,
};

/**
 * Required Button props that must be present for validation to pass
 */
const REQUIRED_BUTTON_PROPS = {
  positionAnchorsState: DEFAULT_POSITION_ANCHORS_STATE,
  buttonSize: "medium" as const,
  buttonVariant: "primary" as const,
  appliedGlobalStyle: true,
  minWidth: "64px",
  width: "auto",
  height: "auto",
  zIndex: 0,
};

/**
 * Create a base64-encoded lp-profile header value
 */
function createLpProfileHeader(ownerId: string): string {
  const profile: LpProfile = {
    accountId: 12345,
    accessId: ownerId,
    email: "loop-agent@example.com",
    policy: {
      groups: [],
      role: 1,
    },
    firstName: "Loop",
    lastName: "Agent",
    enabled: true,
    userUuid: "loop-agent-user-uuid",
  };

  return Buffer.from(JSON.stringify(profile)).toString("base64");
}

/**
 * Add missing required props to Button nodes in CraftJSON
 * Builder4 validation requires certain fields on Button nodes
 */
function addMissingButtonProps(craftJson: CraftJSON): CraftJSON {
  const result = { ...craftJson };

  for (const [nodeId, node] of Object.entries(result)) {
    if (nodeId === "version" || typeof node === "number") continue;

    if (
      typeof node === "object" &&
      node.type?.resolvedName === "Button"
    ) {
      const props = node.props as Record<string, unknown>;

      // Add any missing required props
      for (const [key, defaultValue] of Object.entries(REQUIRED_BUTTON_PROPS)) {
        if (!(key in props)) {
          props[key] = defaultValue;
        }
      }
    }
  }

  return result;
}

/**
 * Builder4 API Client class
 */
export class Builder4Client {
  private apiUrl: string;
  private ownerId: string;
  private globalStyleId: string;

  constructor(options?: {
    apiUrl?: string;
    ownerId?: string;
    globalStyleId?: string;
  }) {
    this.apiUrl = options?.apiUrl || BUILDER4_API_URL;
    this.ownerId = options?.ownerId || BUILDER4_OWNER_ID;
    this.globalStyleId = options?.globalStyleId || BUILDER4_GLOBAL_STYLE_ID;
  }

  /**
   * Create a new page in Builder4
   */
  async createPage(
    name: string,
    craftJson: CraftJSON,
    options?: {
      domain?: string;
      path?: string;
      globalStyleId?: string;
    }
  ): Promise<CreatePageResponse> {
    // Add missing Button props to pass validation
    const fixedCraftJson = addMissingButtonProps(craftJson);

    const requestBody: CreatePageRequest = {
      name,
      craft_json: fixedCraftJson,
      global_style_id: options?.globalStyleId || this.globalStyleId,
    };

    if (options?.domain) {
      requestBody.domain = options.domain;
    }
    if (options?.path) {
      requestBody.path = options.path;
    }

    const response = await fetch(`${this.apiUrl}/pages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "lp-profile": createLpProfileHeader(this.ownerId),
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to create page in Builder4: ${response.status} ${response.statusText} - ${errorText}`
      );
    }

    return response.json();
  }

  /**
   * Update an existing page in Builder4
   */
  async updatePage(
    pageId: string,
    updates: {
      name?: string;
      craftJson?: CraftJSON;
      domain?: string;
      path?: string;
      globalStyleId?: string;
    }
  ): Promise<PageResponse> {
    const requestBody: Record<string, unknown> = {};

    if (updates.name) {
      requestBody.name = updates.name;
    }
    if (updates.craftJson) {
      requestBody.craft_json = addMissingButtonProps(updates.craftJson);
    }
    if (updates.domain) {
      requestBody.domain = updates.domain;
    }
    if (updates.path) {
      requestBody.path = updates.path;
    }
    if (updates.globalStyleId) {
      requestBody.global_style_id = updates.globalStyleId;
    }

    const response = await fetch(`${this.apiUrl}/pages/${pageId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "lp-profile": createLpProfileHeader(this.ownerId),
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to update page in Builder4: ${response.status} ${response.statusText} - ${errorText}`
      );
    }

    return response.json();
  }

  /**
   * Get a page by ID
   */
  async getPage(pageId: string): Promise<PageResponse> {
    const response = await fetch(`${this.apiUrl}/pages/${pageId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "lp-profile": createLpProfileHeader(this.ownerId),
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to get page from Builder4: ${response.status} ${response.statusText} - ${errorText}`
      );
    }

    return response.json();
  }

  /**
   * Delete a page by ID
   */
  async deletePage(pageId: string): Promise<void> {
    const response = await fetch(`${this.apiUrl}/pages/${pageId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        "lp-profile": createLpProfileHeader(this.ownerId),
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to delete page from Builder4: ${response.status} ${response.statusText} - ${errorText}`
      );
    }
  }

  /**
   * Get the Builder4 editor URL for a page
   */
  getEditorUrl(pageId: string): string {
    // Assuming the frontend is on the same host or a configured URL
    const frontendUrl = process.env.BUILDER4_FRONTEND_URL || "http://localhost:5173";
    return `${frontendUrl}/page/${pageId}`;
  }
}

// Default client instance
let defaultClient: Builder4Client | null = null;

/**
 * Get the default Builder4 client instance
 */
export function getBuilder4Client(): Builder4Client {
  if (!defaultClient) {
    defaultClient = new Builder4Client();
  }
  return defaultClient;
}

/**
 * Convenience function to save a page to Builder4
 */
export async function savePageToBuilder4(
  name: string,
  craftJson: CraftJSON,
  options?: {
    domain?: string;
    path?: string;
    globalStyleId?: string;
  }
): Promise<{ pageId: string; editorUrl: string }> {
  const client = getBuilder4Client();
  const result = await client.createPage(name, craftJson, options);

  return {
    pageId: result.id,
    editorUrl: client.getEditorUrl(result.id),
  };
}
