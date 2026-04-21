import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ChatLayout } from "@/components/ChatLayout";

interface ChatDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ChatDetailPage({ params }: ChatDetailPageProps) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id } = await params;
  return <ChatLayout conversationId={id} />;
}
