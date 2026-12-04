import assert from "node:assert/strict";
import { test } from "node:test";
import { McpHost } from "@omnichat/mcp-host";

test("waits for asynchronous stream event consumers before completing", async () => {
  const chunks = [
    {
      choices: [{ index: 0, delta: { content: "Hello" }, finish_reason: null }],
    },
    {
      choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
    },
  ];
  const streamBody = [
    ...chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`),
    "data: [DONE]\n\n",
  ].join("");
  const originalFetch = globalThis.fetch;
  let requestPayload: Record<string, unknown> | undefined;
  globalThis.fetch = async (_input, init) => {
    requestPayload = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return new Response(streamBody, {
      headers: { "Content-Type": "text/event-stream" },
    });
  };

  try {
    const { streamOpenAIWithTools } = await import("./ai.js");
    const events: string[] = [];

    await streamOpenAIWithTools(
      [{ role: "user", content: "Say hello." }],
      new McpHost(),
      [],
      async (event) => {
        if (event.type === "text") {
          events.push("text-start");
          await new Promise((resolve) => setTimeout(resolve, 5));
          events.push("text-written");
        } else if (event.type === "done") {
          events.push("done");
        }
      },
      { name: "Ishita", email: "mankirat@example.com" }
    );

    assert.deepEqual(events, ["text-start", "text-written", "done"]);
    assert.equal(requestPayload?.reasoning_effort, "low");
    const requestMessages = requestPayload?.messages as
      | Array<{ role: string; content: string }>
      | undefined;
    const systemPrompt = requestMessages?.find((item) => item.role === "system")?.content ?? "";
    assert.match(systemPrompt, /User Name: Ishita/);
    assert.match(systemPrompt, /User Email: mankirat@example\.com/);
    assert.doesNotMatch(systemPrompt, /Mankirat Kaur|mkdhingra05@gmail\.com/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
