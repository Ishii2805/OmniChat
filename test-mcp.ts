import { PrismaClient } from "@prisma/client";
import { decrypt } from "@omnichat/db";
import { getGoogleCalendarServerConfig } from "@omnichat/mcp-host";
import { McpHost } from "@omnichat/mcp-host";

const prisma = new PrismaClient();
async function run() {
  const integration = await prisma.integration.findFirst({ where: { service: "google" } });
  if (!integration) return console.log("No google integration found");
  
  console.log("Found integration:", integration.service);
  const token = decrypt(integration.accessToken);
  console.log("Decrypted token OK? :", token.length > 0);
  
  const mcp = new McpHost();
  const config = getGoogleCalendarServerConfig(token);
  try {
    await mcp.connect(config);
    console.log("Connected to Google Calendar Server!");
    const tools = mcp.getAllTools();
    console.log("Tools found:", tools.length);
    console.log(tools.map(t => t.name).join(", "));
  } catch (err) {
    console.error("Failed to connect:", err);
  }
}
run();
