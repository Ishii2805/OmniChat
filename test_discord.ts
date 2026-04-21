import dotenv from "dotenv";
dotenv.config();

async function run() {
    const token = process.env.DISCORD_BOT_TOKEN;
    try {
      const gmRes = await fetch("https://discord.com/api/v10/users/@me/guilds", {
        headers: { Authorization: `Bot ${token}` }
      });
      const guilds = await gmRes.json();
      let targetGuild = guilds[0];
      
      const chRes = await fetch(`https://discord.com/api/v10/guilds/${targetGuild.id}/channels`, {
        headers: { Authorization: `Bot ${token}` }
      });
      const channels = await chRes.json();
      console.log("Channels:", JSON.stringify(channels).substring(0, 100));

      const chName = "general";
      let targetChannel = channels.find((c: any) => c.name.toLowerCase() === chName && c.type === 0);
      console.log("Target channel:", targetChannel);

      const msgRes = await fetch(`https://discord.com/api/v10/channels/${targetChannel.id}/messages`, {
        method: "POST",
        headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Testing script" })
      });
      console.log("Msg Send Response status:", msgRes.status, await msgRes.text());
    } catch (e: any) {
      console.log("Error:", e.message);
    }
}
run();
