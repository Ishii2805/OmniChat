import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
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
export class McpHost {
  private servers: Map<ServiceName, ActiveMcpServer> = new Map();
  private connecting: Map<ServiceName, Promise<void>> = new Map();

  /**
   * Connect to an MCP server if not already connected.
   * Uses StdioClientTransport for local servers, SSEClientTransport for remote.
   */
  async connect(config: McpServerConfig): Promise<ActiveMcpServer> {
    const existing = this.servers.get(config.name);
    if (existing) return existing;

    // Avoid duplicate connection attempts
    const pending = this.connecting.get(config.name);
    if (pending) {
      await pending;
      return this.servers.get(config.name)!;
    }

    const connectPromise = this._doConnect(config);
    this.connecting.set(config.name, connectPromise);
    try {
      await connectPromise;
    } finally {
      this.connecting.delete(config.name);
    }

    return this.servers.get(config.name)!;
  }

  private async _doConnect(config: McpServerConfig): Promise<void> {
    const client = new Client(
      { name: "omnichat-mcp-host", version: "0.1.0" },
      { capabilities: {} }
    );

    let transport;
    if (config.url) {
      // Remote MCP server via SSE
      transport = new SSEClientTransport(new URL(config.url));
    } else if (config.command) {
      // Local MCP server via stdio
      transport = new StdioClientTransport({
        command: config.command,
        args: config.args ?? [],
        env: { ...process.env, ...(config.env ?? {}) } as Record<string, string>,
      });
    } else {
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
  async disconnect(name: ServiceName): Promise<void> {
    const server = this.servers.get(name);
    if (!server) return;
    await server.client.close();
    this.servers.delete(name);
  }

  /**
   * Disconnect all servers (clean shutdown).
   */
  async disconnectAll(): Promise<void> {
    await Promise.all(
      Array.from(this.servers.keys()).map((name) => this.disconnect(name))
    );
  }

  /**
   * Get all tools from all connected servers, prefixed with server name.
   * Returns in Anthropic tool_use format.
   */
  getAllTools(): Array<{
    name: string;
    description: string;
    input_schema: Record<string, unknown>;
    _serverName: ServiceName;
  }> {
    const allTools: Array<{
      name: string;
      description: string;
      input_schema: Record<string, unknown>;
      _serverName: ServiceName;
    }> = [];

    for (const [serverName, server] of this.servers) {
      for (const tool of server.tools) {
        allTools.push({
          name: `${serverName}__${tool.name}`,
          description: `[${server.displayName}] ${tool.description ?? ""}`,
          input_schema: (tool.inputSchema as Record<string, unknown>) ?? { type: "object", properties: {} },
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
  async callTool(
    prefixedName: string,
    input: Record<string, unknown>
  ): Promise<unknown> {
    const separatorIdx = prefixedName.indexOf("__");
    if (separatorIdx === -1) {
      throw new Error(`Invalid tool name format: ${prefixedName}. Expected "serverName__toolName"`);
    }

    const serverName = prefixedName.substring(0, separatorIdx) as ServiceName;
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
  isConnected(name: ServiceName): boolean {
    return this.servers.has(name);
  }

  /**
   * Get all connected server names.
   */
  getConnectedServers(): ServiceName[] {
    return Array.from(this.servers.keys());
  }

  /**
   * Get a specific server by name.
   */
  getServer(name: ServiceName): ActiveMcpServer | undefined {
    return this.servers.get(name);
  }
}
