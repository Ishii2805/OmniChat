"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.McpHost = void 0;
const index_js_1 = require("@modelcontextprotocol/sdk/client/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/client/stdio.js");
const sse_js_1 = require("@modelcontextprotocol/sdk/client/sse.js");
/**
 * MCP Host — manages connections to multiple MCP servers simultaneously.
 * Each user gets their own McpHost instance (or servers are scoped per-request).
 */
class McpHost {
    servers = new Map();
    connecting = new Map();
    /**
     * Connect to an MCP server if not already connected.
     * Uses StdioClientTransport for local servers, SSEClientTransport for remote.
     */
    async connect(config) {
        const existing = this.servers.get(config.name);
        if (existing)
            return existing;
        // Avoid duplicate connection attempts
        const pending = this.connecting.get(config.name);
        if (pending) {
            await pending;
            return this.servers.get(config.name);
        }
        const connectPromise = this._doConnect(config);
        this.connecting.set(config.name, connectPromise);
        try {
            await connectPromise;
        }
        finally {
            this.connecting.delete(config.name);
        }
        return this.servers.get(config.name);
    }
    async _doConnect(config) {
        const client = new index_js_1.Client({ name: "omnichat-mcp-host", version: "0.1.0" }, { capabilities: {} });
        let transport;
        if (config.url) {
            // Remote MCP server via SSE
            transport = new sse_js_1.SSEClientTransport(new URL(config.url));
        }
        else if (config.command) {
            // Local MCP server via stdio
            transport = new stdio_js_1.StdioClientTransport({
                command: config.command,
                args: config.args ?? [],
                env: { ...process.env, ...(config.env ?? {}) },
            });
        }
        else {
            throw new Error(`McpServerConfig for ${config.name} needs either url or command`);
        }
        await client.connect(transport);
        // Fetch available tools from the server
        const { tools } = await client.listTools();
        this.servers.set(config.name, {
            name: config.name,
            displayName: config.displayName,
            client,
            tools,
        });
    }
    /**
     * Disconnect a specific MCP server.
     */
    async disconnect(name) {
        const server = this.servers.get(name);
        if (!server)
            return;
        await server.client.close();
        this.servers.delete(name);
    }
    /**
     * Disconnect all servers (clean shutdown).
     */
    async disconnectAll() {
        await Promise.all(Array.from(this.servers.keys()).map((name) => this.disconnect(name)));
    }
    /**
     * Get all tools from all connected servers, prefixed with server name.
     * Returns in Anthropic tool_use format.
     */
    getAllTools() {
        const allTools = [];
        for (const [serverName, server] of this.servers) {
            for (const tool of server.tools) {
                allTools.push({
                    name: `${serverName}__${tool.name}`,
                    description: `[${server.displayName}] ${tool.description ?? ""}`,
                    input_schema: tool.inputSchema ?? { type: "object", properties: {} },
                    _serverName: serverName,
                });
            }
        }
        return allTools;
    }
    /**
     * Call a tool by its prefixed name (e.g. "filesystem__read_file").
     * Routes to the correct MCP server automatically.
     */
    async callTool(prefixedName, input) {
        const separatorIdx = prefixedName.indexOf("__");
        if (separatorIdx === -1) {
            throw new Error(`Invalid tool name format: ${prefixedName}. Expected "serverName__toolName"`);
        }
        const serverName = prefixedName.substring(0, separatorIdx);
        const toolName = prefixedName.substring(separatorIdx + 2);
        const server = this.servers.get(serverName);
        if (!server) {
            throw new Error(`MCP server "${serverName}" is not connected`);
        }
        const result = await server.client.callTool({ name: toolName, arguments: input });
        return result;
    }
    /**
     * Check if a specific server is connected.
     */
    isConnected(name) {
        return this.servers.has(name);
    }
    /**
     * Get all connected server names.
     */
    getConnectedServers() {
        return Array.from(this.servers.keys());
    }
    /**
     * Get a specific server by name.
     */
    getServer(name) {
        return this.servers.get(name);
    }
}
exports.McpHost = McpHost;
//# sourceMappingURL=McpHost.js.map