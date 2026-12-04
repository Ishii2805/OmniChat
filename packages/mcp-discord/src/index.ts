#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const server = new Server(
  { name: "omnichat-mcp-discord", version: "0.1.0" },
  { capabilities: { tools: {} } }
);

const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN || "";
const DISCORD_API = "https://discord.com/api/v10";

async function discordRequest(path: string, options: RequestInit = {}) {
  const res = await fetch(`${DISCORD_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bot ${DISCORD_BOT_TOKEN}`,
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    },
  });
  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Discord API error ${res.status}: ${error}`);
  }
  return res.json();
}

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "send_message",
      description:
        "Send a message to a Discord channel by channel name or ID",
      inputSchema: {
        type: "object",
        properties: {
          channel: {
            type: "string",
            description:
              "The channel name (e.g. 'general') or channel ID to send the message to",
          },
          message: {
            type: "string",
            description: "The message content to send",
          },
          guild_id: {
            type: "string",
            description:
              "Optional: The Discord server/guild ID. If omitted, uses the first available guild.",
          },
        },
        required: ["channel", "message"],
      },
    },
    {
      name: "list_channels",
      description: "List all text channels in a Discord server",
      inputSchema: {
        type: "object",
        properties: {
          guild_id: {
            type: "string",
            description: "Optional: The Discord server/guild ID",
          },
        },
        required: [],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "send_message") {
    const { channel, message, guild_id } = args as {
      channel: string;
      message: string;
      guild_id?: string;
    };

    let guildId = guild_id;
    if (!guildId) {
      const guilds = (await discordRequest("/users/@me/guilds")) as Array<{
        id: string;
        name: string;
      }>;
      if (!guilds || guilds.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: "Error: Bot is not in any Discord servers.",
            },
          ],
          isError: true,
        };
      }
      guildId = guilds[0].id;
    }

    const channels = (await discordRequest(
      `/guilds/${guildId}/channels`
    )) as Array<{ id: string; name: string; type: number }>;

    const textChannels = channels.filter((c) => c.type === 0);
    const targetChannel = textChannels.find(
      (c) =>
        c.id === channel ||
        c.name.toLowerCase() === channel.toLowerCase().replace(/^#/, "")
    );

    if (!targetChannel) {
      const list = textChannels.map((c) => `#${c.name}`).join(", ");
      return {
        content: [
          {
            type: "text",
            text: `Error: Channel "${channel}" not found. Available channels: ${list}`,
          },
        ],
        isError: true,
      };
    }

    await discordRequest(`/channels/${targetChannel.id}/messages`, {
      method: "POST",
      body: JSON.stringify({ content: message }),
    });

    return {
      content: [
        {
          type: "text",
          text: `✅ Message sent successfully to #${targetChannel.name}`,
        },
      ],
    };
  }

  if (name === "list_channels") {
    const { guild_id } = args as { guild_id?: string };

    let guildId = guild_id;
    if (!guildId) {
      const guilds = (await discordRequest("/users/@me/guilds")) as Array<{
        id: string;
        name: string;
      }>;
      if (!guilds || guilds.length === 0) {
        return {
          content: [{ type: "text", text: "Bot is not in any Discord servers." }],
          isError: true,
        };
      }
      guildId = guilds[0].id;
    }

    const channels = (await discordRequest(
      `/guilds/${guildId}/channels`
    )) as Array<{ id: string; name: string; type: number }>;

    const textChannels = channels.filter((c) => c.type === 0);
    const list = textChannels
      .map((c) => `#${c.name} (ID: ${c.id})`)
      .join("\n");

    return {
      content: [{ type: "text", text: `Discord channels:\n${list}` }],
    };
  }

  return {
    content: [{ type: "text", text: `Unknown tool: ${name}` }],
    isError: true,
  };
});

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("mcp-discord started");
}

run().catch(console.error);
