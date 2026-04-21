import { McpHost } from "@omnichat/mcp-host";
async function run() {
  const mcp = new McpHost();
  await mcp.connect({
    name: "gmail",
    displayName: "Gmail",
    command: "npx",
    args: ["-y", "@omnichat/mcp-gdocs"],
  });
  console.log("Connected to universal tools under name gmail");
  try {
    const result = await mcp.callTool("gmail__read_recent_emails", {});
    console.log("Result:", result);
  } catch (err) {
    console.error("Execution error:", err);
  }
}
run();
