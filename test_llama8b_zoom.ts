import Groq from "groq-sdk";
import dotenv from "dotenv";
dotenv.config({ path: "/Users/mankiratkaur/Desktop/Omnicopilot/apps/server/.env" });

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function test() {
  try {
    const res = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: "You are a helpful assistant with tools." },
        { role: "user", content: "Create a 30-minute Zoom call for next Monday at 2 PM with the topic 'Project Review'." }
      ],
      tools: [
        {
          type: "function",
          function: {
            name: "omniverse__create_zoom_meeting",
            description: "Create a Zoom meeting",
            parameters: {
              type: "object",
              properties: {
                topic: { type: "string" },
                startTime: { type: "string" },
                duration: { type: "number" }
              },
              required: ["topic"]
            }
          }
        }
      ],
      tool_choice: "auto"
    });
    console.log("Response:", JSON.stringify(res.choices[0].message, null, 2));
  } catch (e: any) {
    console.log("Error:", e.message);
  }
}
test();
