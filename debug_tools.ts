import { McpHost } from "./packages/mcp-host/src/McpHost";
import { decrypt } from "./packages/db/src/index";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: "./apps/server/.env" });

async function debug() {
  const mcpHost = new McpHost();
  try {
    await mcpHost.connect({
      name: "omniverse" as any,
      displayName: "Universal Workspace Tools",
      command: "npx",
      args: ["-y", "tsx", path.join(process.cwd(), "packages/mcp-gdocs/src/index.ts")],
      env: {
        DISCORD_BOT_TOKEN: process.env.DISCORD_BOT_TOKEN || "",
      },
    });
    const tools = mcpHost.getAllTools();
    console.log("LOADED TOOLS:", tools.map(t => t.name));
    await mcpHost.disconnectAll();
  } catch (e: any) {
    console.log("Error:", e.message);
  }
}
debug();
