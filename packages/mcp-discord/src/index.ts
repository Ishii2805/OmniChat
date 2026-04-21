#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new Server(
  { name: "omnichat-mcp-discord", version: "0.1.0" },
  { capabilities: { tools: {} } }
);

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("mcp-discord started");
}

run().catch(console.error);
