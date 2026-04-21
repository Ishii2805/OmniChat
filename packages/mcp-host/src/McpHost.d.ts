import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import type { ServiceName, McpServerConfig } from "@omnichat/types";
export interface ActiveMcpServer {
    name: ServiceName;
    displayName: string;
    client: Client;
    tools: Tool[];
}
/**
 * MCP Host — manages connections to multiple MCP servers simultaneously.
 * Each user gets their own McpHost instance (or servers are scoped per-request).
 */
export declare class McpHost {
    private servers;
    private connecting;
    /**
     * Connect to an MCP server if not already connected.
     * Uses StdioClientTransport for local servers, SSEClientTransport for remote.
     */
    connect(config: McpServerConfig): Promise<ActiveMcpServer>;
    private _doConnect;
    /**
     * Disconnect a specific MCP server.
     */
    disconnect(name: ServiceName): Promise<void>;
    /**
     * Disconnect all servers (clean shutdown).
     */
    disconnectAll(): Promise<void>;
    /**
     * Get all tools from all connected servers, prefixed with server name.
     * Returns in Anthropic tool_use format.
     */
    getAllTools(): Array<{
        name: string;
        description: string;
        input_schema: Record<string, unknown>;
        _serverName: ServiceName;
    }>;
    /**
     * Call a tool by its prefixed name (e.g. "filesystem__read_file").
     * Routes to the correct MCP server automatically.
     */
    callTool(prefixedName: string, input: Record<string, unknown>): Promise<unknown>;
    /**
     * Check if a specific server is connected.
     */
    isConnected(name: ServiceName): boolean;
    /**
     * Get all connected server names.
     */
    getConnectedServers(): ServiceName[];
    /**
     * Get a specific server by name.
     */
    getServer(name: ServiceName): ActiveMcpServer | undefined;
}
//# sourceMappingURL=McpHost.d.ts.map