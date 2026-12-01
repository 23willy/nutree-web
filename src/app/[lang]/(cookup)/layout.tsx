import { ReactNode } from "react";
import { ChatShell } from "@/features/chat/views/ChatView";

// /chat and /recipes share one shell (header, sidebar with chats + recipes, stores rehydrated once);
// as a route-group layout it stays mounted when switching between them, so only the page content swaps and the sidebar keeps its state
export default function CookupLayout({ children }: { children: ReactNode }) {
    return <ChatShell>{children}</ChatShell>;
}