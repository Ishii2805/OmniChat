import Groq from "groq-sdk";
import dotenv from "dotenv";
import path from "path";
import { McpHost } from "./packages/mcp-host/src/McpHost";

dotenv.config({ path: "/Users/mankiratkaur/Desktop/Omnicopilot/apps/server/.env" });

async function test() {
  const mcpHost = new McpHost();
  try {
    await mcpHost.connect({
      name: "omniverse" as any,
      displayName: "Universal Workspace Tools",
      command: "npx",
      args: ["-y", "tsx", path.join(process.cwd(), "packages/mcp-gdocs/src/index.ts")],
      env: {
        ZOOM_ACCOUNT_ID: process.env.ZOOM_ACCOUNT_ID ?? "",
        ZOOM_CLIENT_ID: process.env.ZOOM_CLIENT_ID ?? "",
        ZOOM_CLIENT_SECRET: process.env.ZOOM_CLIENT_SECRET ?? "",
      }
    });

    console.log("Calling Zoom Tool with new credentials...");
    const result = await mcpHost.callTool("omniverse__create_zoom_meeting", {
      topic: "Project Review via Test Script",
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      duration: 30
    });

    console.log("Result:", JSON.stringify(result, null, 2));

  } catch (e: any) {
    console.error("Test Error:", e.message);
  } finally {
    await mcpHost.disconnectAll();
  }
}
test();
