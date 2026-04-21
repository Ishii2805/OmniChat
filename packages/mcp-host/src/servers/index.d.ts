import type { McpServerConfig } from "@omnichat/types";
/**
 * Configuration for the Filesystem MCP server.
 * Sandboxed to ALLOWED_PATHS env variable.
 */
export declare function getFilesystemServerConfig(): McpServerConfig;
/**
 * Configuration for Gmail MCP server.
 * Requires Google OAuth access token.
 */
export declare function getGmailServerConfig(accessToken: string): McpServerConfig;
/**
 * Configuration for Google Drive MCP server.
 */
export declare function getGoogleDriveServerConfig(accessToken: string): McpServerConfig;
/**
 * Configuration for Google Calendar MCP server.
 */
export declare function getGoogleCalendarServerConfig(accessToken: string): McpServerConfig;
/**
 * Configuration for Slack MCP server.
 */
export declare function getSlackServerConfig(accessToken: string): McpServerConfig;
/**
 * Configuration for GitHub MCP server.
 */
export declare function getGitHubServerConfig(accessToken: string): McpServerConfig;
/**
 * Configuration for Notion MCP server.
 */
export declare function getNotionServerConfig(accessToken: string): McpServerConfig;
/**
 * Configuration for Discord Custom MCP server.
 */
export declare function getDiscordServerConfig(accessToken: string): McpServerConfig;
/**
 * Configuration for MS Teams Custom MCP server.
 */
export declare function getTeamsServerConfig(accessToken: string): McpServerConfig;
/**
 * Configuration for Zoom Custom MCP server.
 */
export declare function getZoomServerConfig(accessToken: string): McpServerConfig;
/**
 * Configuration for Google Docs/Sheets Custom MCP server.
 */
export declare function getGDocsServerConfig(accessToken: string): McpServerConfig;
/**
 * All server config factories indexed by service name.
 */
export declare const SERVER_CONFIG_FACTORIES: Record<string, ((token: string) => McpServerConfig) | (() => McpServerConfig)>;
//# sourceMappingURL=index.d.ts.map