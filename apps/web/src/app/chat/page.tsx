import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ChatLayout } from "@/components/ChatLayout";

export const metadata = {
  title: "Chat — OmniChat",
  description: "Your universal AI assistant chat interface",
};

export default async function ChatPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <ChatLayout />;
}
