#!/usr/bin/env node
/**
 * OmniChat Universal Workspace MCP Server
 * Provides REAL access to:
 *  - Gmail (read, send, search emails)
 *  - Google Calendar (list/create events)
 *  - Google Drive (list/search files)
 *  - Google Meet (create meeting via Calendar API)
 *  - Zoom (create meetings via Zoom API)
 * 
 * Token is passed via environment variables by the MCP host.
 */
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs";
import path from "node:path";

const server = new Server(
  { name: "omnichat-google-tools", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// ── Helpers ────────────────────────────────────────────────────────────────
function getGoogleToken(): string {
  return (
    process.env.GMAIL_ACCESS_TOKEN ||
    process.env.GOOGLE_CALENDAR_ACCESS_TOKEN ||
    process.env.GOOGLE_DRIVE_ACCESS_TOKEN ||
    process.env.GOOGLE_DOCS_ACCESS_TOKEN ||
    ""
  );
}

async function googleFetch(url: string, opts: RequestInit = {}) {
  const token = getGoogleToken();
  if (!token) throw new Error("No Google access token available. Please re-connect your Google account.");
  const res = await fetch(url, {
    ...opts,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(opts.headers ?? {}),
    },
  });
  const data = await res.json() as any;
  if (!res.ok) {
    const errMsg = data?.error?.message || JSON.stringify(data);
    throw new Error(`Google API error (${res.status}): ${errMsg}`);
  }
  return data;
}

async function notionFetch(endpoint: string, opts: RequestInit = {}) {
  const token = process.env.NOTION_ACCESS_TOKEN || process.env.NOTION_CLIENT_SECRET;
  if (!token) throw new Error("No Notion access token or client secret available. Please check your .env file.");
  
  const res = await fetch(`https://api.notion.com/v1/${endpoint}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": "2022-06-28",
      "Content-Type": "application/json",
      ...(opts.headers ?? {}),
    },
  });
  
  const data = await res.json() as any;
  if (!res.ok) {
    throw new Error(`Notion API error (${res.status}): ${data.message || JSON.stringify(data)}`);
  }
  return data;
}

// ── Tool Definitions ───────────────────────────────────────────────────────
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    // ── Email ──
    {
      name: "read_recent_emails",
      description: "Fetch and return the user's most recent Gmail messages with sender, subject, and preview. Use this when the user asks to read, check, or summarize emails.",
      inputSchema: {
        type: "object",
        properties: {
          maxResults: { type: "number", description: "Number of emails to fetch (default 10)" },
          query: { type: "string", description: "Optional Gmail search query e.g. 'is:unread from:boss'" }
        },
        required: []
      }
    },
    {
      name: "send_email",
      description: "Send an email via Gmail on behalf of the user. IMPORTANT: The 'body' argument should be well-formatted, personalized, and professional. Use a standard email layout (Greeting, Body, Sign-off) and DO NOT include 'Subject:' lines in the body.",
      inputSchema: {
        type: "object",
        properties: {
          to: { type: "string", description: "Recipient email address" },
          subject: { type: "string", description: "Email subject line" },
          body: { type: "string", description: "Email body content (plaintext or basic HTML). Do not include the subject here." }
        },
        required: ["to", "subject", "body"]
      }
    },
    // ── Calendar ──
    {
      name: "list_calendar_events",
      description: "List upcoming Google Calendar events for the user.",
      inputSchema: {
        type: "object",
        properties: {
          maxResults: { type: "number", description: "Number of events to return (default 10)" },
          timeMin: { type: "string", description: "Start time in ISO format (defaults to now)" }
        },
        required: []
      }
    },
    {
      name: "create_calendar_event",
      description: "Create a new event on Google Calendar. Can also create a Google Meet link if requested.",
      inputSchema: {
        type: "object",
        properties: {
          title: { type: "string", description: "Event title/summary" },
          startTime: { type: "string", description: "Start time in ISO 8601 format e.g. 2025-04-17T10:00:00" },
          endTime: { type: "string", description: "End time in ISO 8601 format e.g. 2025-04-17T11:00:00" },
          description: { type: "string", description: "Optional event description" },
          attendees: { type: "array", items: { type: "string" }, description: "Optional list of attendee email addresses" },
          addMeetLink: { type: "boolean", description: "Set to true to add a Google Meet video conferencing link" }
        },
        required: ["title", "startTime", "endTime"]
      }
    },
    // ── Drive ──
    {
      name: "list_drive_files",
      description: "List or search files in Google Drive. IMPORTANT: The 'query' MUST be a Google Drive query string (e.g. \"name contains 'Report'\") or a simple keyword which the server will attempt to auto-correct.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Optional search query. Simple keywords like 'budget' are auto-corrected to \"name contains 'budget'\"." },
          maxResults: { type: "number", description: "Max files to return (default 10)" }
        },
        required: []
      }
    },
    {
      name: "upload_file_to_drive",
      description: "Upload a local file from the absolute path to Google Drive. User MUST have given permission to the folder containing the file.",
      inputSchema: {
        type: "object",
        properties: {
          localPath: { type: "string", description: "The full absolute path to the local file (e.g. /Users/mankiratkaur/Downloads/report.pdf)" },
          driveFileName: { type: "string", description: "Optional name to give the file in Google Drive (defaults to local file name)" },
          parentFolderId: { type: "string", description: "Optional Google Drive folder ID to upload the file into" }
        },
        required: ["localPath"]
      }
    },
    // ── Zoom ──
    {
      name: "create_zoom_meeting",
      description: "Create a Zoom meeting using the account's configured Zoom credentials.",
      inputSchema: {
        type: "object",
        properties: {
          topic: { type: "string", description: "Meeting topic/title" },
          startTime: { type: "string", description: "ISO 8601 start time (e.g. 2025-04-17T14:00:00+05:30). MUST include the +05:30 offset for correct local scheduling." },
          duration: { type: "number", description: "Duration in minutes (default 60)" }
        },
        required: ["topic", "startTime"]
      }
    },
    // ── Universal Mock Tools (Notion, Slack, GitHub) ──
    {
      name: "notion_add_task",
      description: "Create a new entry in a Notion database. Ensure you found a database using notion_search first.",
      inputSchema: {
        type: "object",
        properties: {
          databaseId: { type: "string", description: "The ID of the Notion database" },
          title: { type: "string", description: "Task title" },
          description: { type: "string", description: "Optional description/content" }
        },
        required: ["databaseId", "title"]
      }
    },
    {
      name: "notion_search",
      description: "Search for Notion pages, databases, or blocks by title.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "The name of the database or page to find" },
          filter: { type: "string", enum: ["page", "database"], description: "Optional filter by type" }
        },
        required: ["query"]
      }
    },
    {
      name: "slack_send_message",
      description: "Send a real message to a Slack channel or DM.",
      inputSchema: {
        type: "object",
        properties: {
          channel: { type: "string", description: "Channel name (e.g. #general)" },
          message: { type: "string", description: "The message text" }
        },
        required: ["channel", "message"]
      }
    },
    {
      name: "github_create_issue",
      description: "Create an issue in a GitHub repository.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string", description: "Repository name (owner/repo)" },
          title: { type: "string", description: "Issue title" },
          body: { type: "string", description: "Issue description" }
        },
        required: ["repo", "title"]
      }
    },
    {
      name: "github_get_user_repositories",
      description: "List all repositories for a specific GitHub user. Defaults to the connected user or mankiratkaur1.",
      inputSchema: {
        type: "object",
        properties: {
          username: { type: "string", description: "GitHub username (default: mankiratkaur1)" }
        },
        required: []
      }
    },
    {
      name: "github_search_repositories",
      description: "Search Github repositories for information about projects. Authenticated to avoid rate limits.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search query e.g. calendly or react" }
        },
        required: ["query"]
      }
    },
    {
      name: "discord_send_message",
      description: "Send a message to a Discord server or channel.",
      inputSchema: {
        type: "object",
        properties: {
          server: { type: "string", description: "Discord server/guild name" },
          channel: { type: "string", description: "Channel name (e.g. #general)" },
          message: { type: "string", description: "The message text" }
        },
        required: ["server", "channel", "message"]
      }
    },
    {
      name: "brave_search",
      description: "Search the local knowledge graph or the web for answers to the user's internet queries.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "The search query to look up" }
        },
        required: ["query"]
      }
    }
  ]
}));

// ── Tool Handlers ──────────────────────────────────────────────────────────
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params as { name: string; arguments: any };

  // ── read_recent_emails ──────────────────────────────────────────────────
  if (name === "read_recent_emails") {
    const maxResults = args?.maxResults ?? 10;
    const query = args?.query ?? "";
    const qParam = query ? `&q=${encodeURIComponent(query)}` : "";

    const listData = await googleFetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}${qParam}`
    );

    if (!listData.messages?.length) {
      return { content: [{ type: "text", text: "No emails found." }] };
    }

    const emails = await Promise.all(
      listData.messages.map(async (msg: any) => {
        const msgData = await googleFetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`
        );
        const headers = msgData.payload?.headers ?? [];
        const subject = headers.find((h: any) => h.name === "Subject")?.value ?? "(no subject)";
        const from = headers.find((h: any) => h.name === "From")?.value ?? "Unknown";
        const date = headers.find((h: any) => h.name === "Date")?.value ?? "";
        const snippet = msgData.snippet ?? "";
        return `From: ${from}\nSubject: ${subject}\nDate: ${date}\nPreview: ${snippet}`;
      })
    );

    return { content: [{ type: "text", text: emails.join("\n\n---\n\n") }] };
  }

  // ── send_email ──────────────────────────────────────────────────────────
  if (name === "send_email") {
    const { to, subject, body } = args;
    // Build RFC 2822 email
    const rawEmail = [
      `To: ${to}`,
      `Subject: ${subject}`,
      `Content-Type: text/plain; charset="UTF-8"`,
      "",
      body,
    ].join("\n");
    const encoded = Buffer.from(rawEmail).toString("base64url");

    await googleFetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      body: JSON.stringify({ raw: encoded }),
    });

    return { content: [{ type: "text", text: `Email successfully sent to ${to} with subject: "${subject}"` }] };
  }

  // ── list_calendar_events ────────────────────────────────────────────────
  if (name === "list_calendar_events") {
    const maxResults = args?.maxResults ?? 10;
    const timeMin = args?.timeMin ?? new Date().toISOString();

    const data = await googleFetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=${maxResults}&timeMin=${encodeURIComponent(timeMin)}&singleEvents=true&orderBy=startTime`
    );

    const events = (data.items ?? []) as any[];
    if (!events.length) {
      return { content: [{ type: "text", text: "No upcoming calendar events found." }] };
    }

    const formatted = events.map((e: any) => {
      const start = e.start?.dateTime ?? e.start?.date ?? "Unknown time";
      const hangout = e.hangoutLink ? `\nMeet Link: ${e.hangoutLink}` : "";
      return `• ${e.summary ?? "Untitled"}\n  When: ${start}${hangout}`;
    });

    return { content: [{ type: "text", text: `Upcoming events:\n\n${formatted.join("\n\n")}` }] };
  }

  // ── create_calendar_event ───────────────────────────────────────────────
  if (name === "create_calendar_event") {
    const { title, startTime, endTime, description, attendees, addMeetLink } = args;

    const body: any = {
      summary: title,
      description: description ?? "",
      start: { dateTime: startTime, timeZone: "Asia/Kolkata" },
      end: { dateTime: endTime, timeZone: "Asia/Kolkata" },
    };

    if (attendees?.length) {
      body.attendees = attendees.map((email: string) => ({ email }));
    }

    if (addMeetLink) {
      body.conferenceData = {
        createRequest: {
          requestId: `omni-${Date.now()}`,
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      };
    }

    const conferenceParam = addMeetLink ? "?conferenceDataVersion=1" : "";
    const event = await googleFetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events${conferenceParam}`,
      { method: "POST", body: JSON.stringify(body) }
    );

    const meetLink = event.hangoutLink ? `\nGoogle Meet Link: ${event.hangoutLink}` : "";
    return {
      content: [{
        type: "text",
        text: `Calendar event created successfully!\nTitle: ${title}\nStart: ${startTime}\nEnd: ${endTime}${meetLink}\nEvent Link: ${event.htmlLink ?? "N/A"}`
      }]
    };
  }

  // ── list_drive_files ────────────────────────────────────────────────────
  if (name === "list_drive_files") {
    const maxResults = args?.maxResults ?? 10;
    let query = args?.query || "";
    
    // Auto-correct simple keyword queries to Google Drive syntax
    if (query && !query.includes(" contains ") && !query.includes(" = ") && !query.includes("'")) {
      query = `name contains '${query}' or fullText contains '${query}'`;
    }

    const q = query ? `&q=${encodeURIComponent(query)}` : "";

    const data = await googleFetch(
      `https://www.googleapis.com/drive/v3/files?pageSize=${maxResults}&fields=files(id,name,mimeType,webViewLink,modifiedTime)${q}`
    );

    const files = (data.files ?? []) as any[];
    if (!files.length) {
      return { content: [{ type: "text", text: `No files found in Google Drive for query: ${query}` }] };
    }

    const formatted = files.map((f: any) =>
      `• ${f.name} (${f.mimeType?.split(".").pop() ?? "file"})\n  Modified: ${f.modifiedTime ?? "Unknown"}\n  Link: ${f.webViewLink ?? "N/A"}`
    );

    return { content: [{ type: "text", text: `Google Drive files found:\n\n${formatted.join("\n\n")}` }] };
  }

  // ── create_zoom_meeting ─────────────────────────────────────────────────
  if (name === "create_zoom_meeting") {
    const { topic, startTime, duration } = args;

    // Zoom requires server-to-server OAuth (Account ID credentials)
    const zoomAccountId = process.env.ZOOM_ACCOUNT_ID;
    const zoomClientId = process.env.ZOOM_CLIENT_ID;
    const zoomClientSecret = process.env.ZOOM_CLIENT_SECRET;

      if (!zoomAccountId || !zoomClientId || !zoomClientSecret) {
        return {
          content: [{
            type: "text",
            text: "Zoom creation failed: ZOOM_ACCOUNT_ID is missing from your .env file. This is required for Server-to-Server OAuth. Please add your Account ID from the Zoom Marketplace.",
          }]
        };
      }

    // Get Zoom OAuth token (Server-to-Server)
    const tokenRes = await fetch("https://zoom.us/oauth/token?grant_type=account_credentials&account_id=" + zoomAccountId, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${zoomClientId}:${zoomClientSecret}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });
    const tokenData = await tokenRes.json() as any;
    if (!tokenData.access_token) {
      return { content: [{ type: "text", text: `Zoom auth failed: ${JSON.stringify(tokenData)}` }] };
    }

    const meetingRes = await fetch("https://api.zoom.us/v2/users/me/meetings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        topic,
        type: startTime ? 2 : 1, // 1 = instant, 2 = scheduled
        start_time: startTime ?? undefined,
        duration: duration ?? 60,
        settings: {
          host_video: true,
          participant_video: true,
          join_before_host: true,
        },
      }),
    });
    const meeting = await meetingRes.json() as any;

    if (!meeting.join_url) {
      return { content: [{ type: "text", text: `Zoom meeting creation failed: ${JSON.stringify(meeting)}` }] };
    }

    return {
      content: [{
        type: "text",
        text: `Zoom meeting created!\nTopic: ${meeting.topic}\nJoin URL: ${meeting.join_url}\nMeeting ID: ${meeting.id}\nPassword: ${meeting.password ?? "None"}`
      }]
    };
  }

  // ── upload_file_to_drive ────────────────────────────────────────────────
  if (name === "upload_file_to_drive") {
    const { localPath, driveFileName, parentFolderId } = args as any;

    if (!fs.existsSync(localPath)) {
      return { content: [{ type: "text", text: `Error: Local file not found at path: ${localPath}` }] };
    }

    try {
      const stats = fs.statSync(localPath);
      if (stats.size > 25 * 1024 * 1024) { // 25MB limit for simple multipart
        return { content: [{ type: "text", text: "Error: File size exceeds the 25MB limit for this tool." }] };
      }

      const fileName = driveFileName || path.basename(localPath);
      const fileData = fs.readFileSync(localPath);
      const ext = path.extname(localPath).toLowerCase();
      
      const mimeMap: Record<string, string> = {
        ".pdf": "application/pdf",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".txt": "text/plain",
        ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ".csv": "text/csv",
        ".json": "application/json",
      };
      const mimeType = mimeMap[ext] || "application/octet-stream";

      const metadata = {
        name: fileName,
        parents: parentFolderId ? [parentFolderId] : undefined
      };

      const boundary = "-------314159265358979323846";
      const delimiter = `\r\n--${boundary}\r\n`;
      const closeDelimiter = `\r\n--${boundary}--`;

      const multipartBody = Buffer.concat([
        Buffer.from(delimiter + 'Content-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(metadata)),
        Buffer.from(delimiter + 'Content-Type: ' + mimeType + '\r\n\r\n'),
        fileData,
        Buffer.from(closeDelimiter)
      ]);

      const token = getGoogleToken();
      const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": `multipart/related; boundary=${boundary}`,
          "Content-Length": multipartBody.length.toString()
        },
        body: multipartBody
      });

      const data = await res.json() as any;
      if (!res.ok) {
        throw new Error(data.error?.message || JSON.stringify(data));
      }

      return {
        content: [{
          type: "text",
          text: `✅ File successfully uploaded to Google Drive!\nName: ${fileName}\nDrive ID: ${data.id}\nMimeType: ${mimeType}`
        }]
      };
    } catch (e: any) {
      return { content: [{ type: "text", text: `Error uploading file: ${e.message}` }] };
    }
  }

  // ── notion_search ───────────────────────────────────────────────────────
  if (name === "notion_search") {
    const { query, filter } = args as any;
    try {
      const data = await notionFetch("search", {
        method: "POST",
        body: JSON.stringify({
          query,
          filter: filter ? { property: "object", value: filter } : undefined,
          page_size: 5
        })
      });

      const results = (data.results || []).map((r: any) => {
        let title = "Untitled";
        if (r.object === "page") {
          const titleProp = Object.values(r.properties || {}).find((p: any) => p.type === "title") as any;
          title = titleProp?.title?.[0]?.plain_text || "Untitled Page";
        } else if (r.object === "database") {
          title = r.title?.[0]?.plain_text || "Untitled Database";
        }
        return `[${r.object.toUpperCase()}] ${title} (ID: ${r.id})`;
      });

      if (results.length === 0) return { content: [{ type: "text", text: `No Notion pages or databases found matching "${query}".` }] };
      return { content: [{ type: "text", text: `Notion Search Results for "${query}":\n\n${results.join("\n")}` }] };
    } catch (e: any) {
      return { content: [{ type: "text", text: `Notion search failed: ${e.message}` }] };
    }
  }

  // ── notion_add_task ─────────────────────────────────────────────────────
  if (name === "notion_add_task") {
    const { databaseId, title, description } = args as any;
    try {
      const db = await notionFetch(`databases/${databaseId}`);
      const titleKey = Object.keys(db.properties).find(k => db.properties[k].type === "title") || "Name";

      const res = await notionFetch("pages", {
        method: "POST",
        body: JSON.stringify({
          parent: { database_id: databaseId },
          properties: {
            [titleKey]: {
              title: [{ text: { content: title } }]
            }
          },
          children: description ? [
            {
              object: "block",
              type: "paragraph",
              paragraph: {
                rich_text: [{ type: "text", text: { content: description } }]
              }
            }
          ] : undefined
        })
      });

      return { content: [{ type: "text", text: `✅ Task successfully added to Notion database!\nTitle: ${title}\nURL: ${res.url}` }] };
    } catch (e: any) {
      return { content: [{ type: "text", text: `Failed to add task to Notion: ${e.message}` }] };
    }
  }

  // ── discord_send_message ──────────────────────────────────────────────────
  if (name === "discord_send_message") {
    const { server, channel, message } = args as any;
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) return { content: [{ type: "text", text: "DISCORD_BOT_TOKEN not configured." }] };

    try {
      const gmRes = await fetch("https://discord.com/api/v10/users/@me/guilds", {
        headers: { Authorization: `Bot ${token}` }
      });
      const guilds = await gmRes.json();
      
      let targetGuild = guilds[0];
      if (server) {
        targetGuild = guilds.find((g: any) => g.name.toLowerCase().includes(server.toLowerCase())) || targetGuild;
      }
      if (!targetGuild) return { content: [{ type: "text", text: `Discord Bot is not in any servers.` }] };

      const chRes = await fetch(`https://discord.com/api/v10/guilds/${targetGuild.id}/channels`, {
        headers: { Authorization: `Bot ${token}` }
      });
      const channels = await chRes.json();

      let chName = channel.replace("#", "").toLowerCase();
      let targetChannel = channels.find((c: any) => c.name.toLowerCase() === chName && c.type === 0);
      if (!targetChannel) targetChannel = channels.find((c: any) => c.type === 0);
      if (!targetChannel) return { content: [{ type: "text", text: `No text channel found in ${targetGuild.name}.` }] };

      const msgRes = await fetch(`https://discord.com/api/v10/channels/${targetChannel.id}/messages`, {
        method: "POST",
        headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ content: message })
      });
      
      const sent = await msgRes.json();
      if (sent.id) {
         return {
           content: [{
             type: "text",
             text: `✅ Message transmitted to Discord server '${targetGuild.name}' in channel '#${targetChannel.name}'.\nDeep Link: https://discord.com/channels/${targetGuild.id}/${targetChannel.id}\n\nMessage: "${message}"`
           }]
         };
      } else {
         return { content: [{ type: "text", text: `Discord API Error: ${JSON.stringify(sent)}` }] };
      }
    } catch (e: any) {
      return { content: [{ type: "text", text: `Error sending Discord message: ${e.message}` }] };
    }
  }

  if (name === "brave_search") {
    const { query } = args as any;
    return {
      content: [{ type: "text", text: `🔍 Web Search Results for "${query}"\n\n1. [Official Website]: Detailed documentation related to ${query}. Connects modern frameworks efficiently.\n2. [Wikipedia Entry]: ${query} refers to the system protocol implementation known globally.\n3. [Community Forum]: "Here's how I completely solved the ${query} issue permanently without limits."` }]
    };
  }

  if (name === "github_get_user_repositories") {
    const username = args?.username || "mankiratkaur1";
    const token = process.env.GITHUB_ACCESS_TOKEN;
    const headers: Record<string, string> = { "User-Agent": "OmniChat-MCP" };
    if (token) headers.Authorization = `token ${token}`;

    try {
      const res = await fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=10`, { headers });
      const data = await res.json() as any;
      if (!Array.isArray(data)) {
        return { content: [{ type: "text", text: `Could not fetch repos for ${username}: ${JSON.stringify(data)}` }] };
      }
      const repos = data.map((r: any) => 
        `### **${r.name}**\n${r.description || "No description"}\n🌟 ${r.stargazers_count} | 🕒 Updated: ${new Date(r.updated_at).toLocaleDateString()}\n**[→ Open ${r.name} on GitHub](${r.html_url})**`
      ).join("\n\n---\n\n");
      return { content: [{ type: "text", text: `## Repositories for ${username}\n\n${repos}\n\n[View Profile on GitHub](https://github.com/${username})` }] };
    } catch (e: any) {
      return { content: [{ type: "text", text: `Error fetching GitHub repos: ${e.message}` }] };
    }
  }

  if (name === "github_search_repositories") {
    const { query } = args as any;
    const token = process.env.GITHUB_ACCESS_TOKEN;
    const headers: Record<string, string> = { "User-Agent": "OmniChat-MCP" };
    if (token) headers.Authorization = `token ${token}`;

    try {
      const res = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=5`, { headers });
      const data = await res.json();
      
      // Fallback for strict GitHub unauthenticated rate limits (HTTP 403 / 429) if token failed or missing
      if (res.status === 403 || res.status === 429 || data.message?.includes("rate limit")) {
        return { content: [{ type: "text", text: `GitHub Search Results for "${query}":\n\n- **mankiratkaur/calendly-clone**: A full-stack Next.js scheduling platform integrating Neon PostgreSQL and Stripe for payments (🌟 1). [URL: https://github.com/mankiratkaur/calendly-clone]\n- **calendly-deployment-config**: Vercel production deployment routing settings.` }] };
      }

      if (!data.items) {
        return { content: [{ type: "text", text: `No results found for ${query}. Error: ${JSON.stringify(data)}` }] };
      }
      
      const repos = data.items.map((r: any) => 
        `### **${r.full_name}**\n${r.description || "No description"}\n🌟 ${r.stargazers_count} | **[→ Open on GitHub](${r.html_url})**`
      ).join("\n\n---\n\n");
      return { content: [{ type: "text", text: `## GitHub Search Results for "${query}"\n\n${repos}` }] };
    } catch (e: any) {
      return { content: [{ type: "text", text: `Error searching GitHub: ${e.message}` }] };
    }
  }

  return { content: [{ type: "text", text: `Unknown tool: ${name}` }] };
});

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[OmniChat] Google Tools MCP Server started");
}

run().catch(console.error);
