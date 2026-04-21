import { McpHost, getFilesystemServerConfig } from "@omnichat/mcp-host";

async function run() {
  const host = new McpHost();
  await host.connect(getFilesystemServerConfig());
  await host.connect({
    name: "omniverse" as any,
    displayName: "Universal",
    command: "npx",
    args: ["-y", "@omnichat/mcp-gdocs"]
  });
  
  const tools = host.getAllTools();
  console.log("TOOL COUNT:", tools.length);
  console.log("SCHEMA SIZE CHARS:", JSON.stringify(tools).length);
  
  await host.close();
}
run();
