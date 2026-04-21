import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import LandingPage from "./landing";

// Authenticated users → go to chat. Everyone else sees the landing page.
export default async function HomePage() {
  const session = await auth();
  if (session?.user) {
    redirect("/chat");
  }
  return <LandingPage />;
}
