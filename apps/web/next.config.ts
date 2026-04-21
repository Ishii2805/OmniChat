import type { NextConfig } from "next";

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
