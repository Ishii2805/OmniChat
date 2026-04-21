"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SERVER_CONFIG_FACTORIES = void 0;
exports.getFilesystemServerConfig = getFilesystemServerConfig;
exports.getGmailServerConfig = getGmailServerConfig;
exports.getGoogleDriveServerConfig = getGoogleDriveServerConfig;
exports.getGoogleCalendarServerConfig = getGoogleCalendarServerConfig;
exports.getSlackServerConfig = getSlackServerConfig;
exports.getGitHubServerConfig = getGitHubServerConfig;
exports.getNotionServerConfig = getNotionServerConfig;
exports.getDiscordServerConfig = getDiscordServerConfig;
exports.getTeamsServerConfig = getTeamsServerConfig;
exports.getZoomServerConfig = getZoomServerConfig;
exports.getGDocsServerConfig = getGDocsServerConfig;
const path_1 = __importDefault(require("path"));
/**
 * Configuration for the Filesystem MCP server.
 * Sandboxed to ALLOWED_PATHS env variable.
 */
function getFilesystemServerConfig() {
    const allowedPaths = (process.env.ALLOWED_PATHS ?? "")
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
    if (allowedPaths.length === 0) {
        const home = process.env.HOME ?? "/Users";
        allowedPaths.push(path_1.default.join(home, "Desktop"), path_1.default.join(home, "Documents"), path_1.default.join(home, "Downloads"));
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
function getGmailServerConfig(accessToken) {
    return {
        name: "gmail",
        displayName: "Gmail",
        command: "npx",
        args: ["-y", "@modelcontextprotocol/server-gmail"],
        env: {
            GMAIL_ACCESS_TOKEN: accessToken,
        },
    };
}
/**
 * Configuration for Google Drive MCP server.
 */
function getGoogleDriveServerConfig(accessToken) {
    return {
        name: "google_drive",
        displayName: "Google Drive",
        command: "npx",
        args: ["-y", "@modelcontextprotocol/server-google-drive"],
        env: {
            GOOGLE_DRIVE_ACCESS_TOKEN: accessToken,
        },
    };
}
/**
 * Configuration for Google Calendar MCP server.
 */
function getGoogleCalendarServerConfig(accessToken) {
    return {
        name: "google_calendar",
        displayName: "Google Calendar",
        command: "npx",
        args: ["-y", "@modelcontextprotocol/server-google-calendar"],
        env: {
            GOOGLE_CALENDAR_ACCESS_TOKEN: accessToken,
        },
    };
}
/**
 * Configuration for Slack MCP server.
 */
function getSlackServerConfig(accessToken) {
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
function getGitHubServerConfig(accessToken) {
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
function getNotionServerConfig(accessToken) {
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
function getDiscordServerConfig(accessToken) {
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
function getTeamsServerConfig(accessToken) {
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
function getZoomServerConfig(accessToken) {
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
function getGDocsServerConfig(accessToken) {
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
exports.SERVER_CONFIG_FACTORIES = {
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
//# sourceMappingURL=index.js.map