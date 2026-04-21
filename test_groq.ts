import Groq from "groq-sdk";
import dotenv from "dotenv";
dotenv.config({ path: "/Users/mankiratkaur/Desktop/Omnicopilot/apps/server/.env" });

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function test() {
  try {
    const stream = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "You are a bot." },
        { role: "user", content: "Announce to the #general channel in my Discord server that we are launching the new product at 5 PM PST today" }
      ],
      tools: [
        {
          type: "function",
          function: {
            name: "discord_send_message",
            description: "Send discord msg",
            parameters: {
              type: "object",
              properties: {
                server: { type: "string" },
                channel: { type: "string" },
                message: { type: "string" }
              },
              required: ["server", "channel", "message"]
            }
          }
        }
      ],
      stream: true
    });
    for await (const chunk of stream) {
      if (chunk.choices[0]?.delta?.tool_calls) {
        console.log("TOOL:", chunk.choices[0].delta.tool_calls[0].function);
      }
    }
    console.log("Success!");
  } catch (e: any) {
    console.log("Error:", e.message);
  }
}
test();
