import type { McpServerConfig } from "@omnichat/types";
import path from "path";

/**
 * Configuration for the Filesystem MCP server.
 * Sandboxed to ALLOWED_PATHS env variable.
 */
export function getFilesystemServerConfig(): McpServerConfig {
  const allowedPaths = (process.env.ALLOWED_PATHS ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const fallbackPaths = [
    process.env.HOME,
    process.env.USERPROFILE,
    process.cwd(),
    path.resolve(process.cwd(), "Downloads"),
    path.resolve(process.cwd(), "Documents"),
    path.resolve(process.cwd(), "Desktop"),
    path.resolve(process.cwd(), ".."),
  ]
    .filter((value): value is string => Boolean(value))
    .map((value) => path.normalize(value))
    .filter((value, index, arr) => value && arr.indexOf(value) === index);

  if (allowedPaths.length === 0) {
    allowedPaths.push(...fallbackPaths);
  }

  return {
    name: "filesystem",
    displayName: "Local Filesystem",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-filesystem", ...allowedPaths],
    env: {},
  };
}

/**
 * Configuration for Gmail MCP server.
 * Requires Google OAuth access token.
 */
export function getGmailServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "gmail",
    displayName: "Gmail",
    command: "npx",
    args: ["-y", "@omnichat/mcp-gdocs"],
    env: {
      GMAIL_ACCESS_TOKEN: accessToken,
    },
  };
}

/**
 * Configuration for Google Drive MCP server.
 */
export function getGoogleDriveServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "google_drive",
    displayName: "Google Drive",
    command: "npx",
    args: ["-y", "@omnichat/mcp-gdocs"],
    env: {
      GOOGLE_DRIVE_ACCESS_TOKEN: accessToken,
    },
  };
}

/**
 * Configuration for Google Calendar MCP server.
 */
export function getGoogleCalendarServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "google_calendar",
    displayName: "Google Calendar",
    command: "npx",
    args: ["-y", "@omnichat/mcp-gdocs"],
    env: {
      GOOGLE_CALENDAR_ACCESS_TOKEN: accessToken,
    },
  };
}

/**
 * Configuration for Slack MCP server.
 */
export function getSlackServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "slack",
    displayName: "Slack",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-slack"],
    env: {
      SLACK_BOT_TOKEN: accessToken,
    },
  };
}

/**
 * Configuration for GitHub MCP server.
 */
export function getGitHubServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "github",
    displayName: "GitHub",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-github"],
    env: {
      GITHUB_PERSONAL_ACCESS_TOKEN: accessToken,
    },
  };
}

/**
 * Configuration for Notion MCP server.
 */
export function getNotionServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "notion",
    displayName: "Notion",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-notion"],
    env: {
      NOTION_API_TOKEN: accessToken,
    },
  };
}

/**
 * Configuration for Discord Custom MCP server.
 */
export function getDiscordServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "discord",
    displayName: "Discord",
    command: "npx",
    args: ["-y", "@omnichat/mcp-discord"],
    env: {
      DISCORD_BOT_TOKEN: accessToken,
    },
  };
}

/**
 * Configuration for MS Teams Custom MCP server.
 */
export function getTeamsServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "teams",
    displayName: "Microsoft Teams",
    command: "npx",
    args: ["-y", "@omnichat/mcp-teams"],
    env: {
      TEAMS_ACCESS_TOKEN: accessToken,
    },
  };
}

/**
 * Configuration for Zoom Custom MCP server.
 */
export function getZoomServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "zoom",
    displayName: "Zoom",
    command: "npx",
    args: ["-y", "@omnichat/mcp-zoom"],
    env: {
      ZOOM_ACCESS_TOKEN: accessToken,
    },
  };
}

/**
 * Configuration for Google Docs/Sheets Custom MCP server.
 */
export function getGDocsServerConfig(accessToken: string): McpServerConfig {
  return {
    name: "gdocs",
    displayName: "Google Docs/Sheets",
    command: "npx",
    args: ["-y", "@omnichat/mcp-gdocs"],
    env: {
      GOOGLE_DOCS_ACCESS_TOKEN: accessToken,
    },
  };
}

/**
 * All server config factories indexed by service name.
 */
export const SERVER_CONFIG_FACTORIES: Record<
  string,
  ((token: string) => McpServerConfig) | (() => McpServerConfig)
> = {
  filesystem: getFilesystemServerConfig,
  gmail: getGmailServerConfig,
  google_drive: getGoogleDriveServerConfig,
  google_calendar: getGoogleCalendarServerConfig,
  slack: getSlackServerConfig,
  github: getGitHubServerConfig,
  notion: getNotionServerConfig,
  discord: getDiscordServerConfig,
  teams: getTeamsServerConfig,
  zoom: getZoomServerConfig,
  gdocs: getGDocsServerConfig,
};
