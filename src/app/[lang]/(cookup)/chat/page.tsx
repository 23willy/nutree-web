import { ChatView } from "@/features/chat/views/ChatView";
import { getSessionUser } from "@/features/auth/session.server";

// async so the greeting has the first name on its first render
export default async function ChatPage() {
    const user = await getSessionUser();

    return <ChatView name={user?.name ?? ""}></ChatView>;
}
