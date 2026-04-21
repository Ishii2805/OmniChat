import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "../styles/globals.css";
import { Providers } from "@/components/Providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OmniChat — Universal AI Assistant",
  description:
    "One unified AI chat interface connecting Gmail, Google Drive, Calendar, Slack, Notion, GitHub, Discord, Zoom, and more. Powered by Claude AI.",
  keywords: ["AI assistant", "productivity", "gmail", "slack", "notion", "github", "universal chat"],
  openGraph: {
    title: "OmniChat — Universal AI Assistant",
    description: "Connect all your tools. Chat with everything.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
