import dotenv from "dotenv";
import path from "node:path";
import type { NextConfig } from "next";

const projectRoot =
  path.basename(process.cwd()).toLowerCase() === "web"
    ? path.resolve(process.cwd(), "..", "..")
    : process.cwd();
const { parsed } = dotenv.config({ path: path.join(projectRoot, ".env") });

if (process.env.NODE_ENV !== "production" && parsed?.DATABASE_URL) {
  process.env.DATABASE_URL = parsed.DATABASE_URL;
}

const nextConfig: NextConfig = {
  transpilePackages: ["@omnichat/types", "@omnichat/db"],
  images: {
    domains: [
      "lh3.googleusercontent.com",  // Google profile photos
      "avatars.githubusercontent.com", // GitHub avatars
      "cdn.discordapp.com",
    ],
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Access-Control-Allow-Origin", value: process.env.APP_URL ?? "*" },
        ],
      },
    ];
  },
};

export default nextConfig;
