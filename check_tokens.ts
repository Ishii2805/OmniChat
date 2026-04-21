import { McpHost } from "./packages/mcp-host/src/McpHost";
import path from "path";

async function check() {
  const mcpHost = new McpHost();
  await mcpHost.connect({
    name: "omniverse" as any,
    displayName: "Universal Workspace Tools",
    command: "npx",
    args: ["-y", "tsx", path.join(process.cwd(), "packages/mcp-gdocs/src/index.ts")],
    env: {}
  });
  const tools = mcpHost.getAllTools();
  const json = JSON.stringify(tools);
  console.log("TOOL COUNT:", tools.length);
  console.log("SCHEMA CHARS:", json.length);
  console.log("ESTIMATED TOKENS (chars/4):", Math.ceil(json.length / 4));
}
check();
