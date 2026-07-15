"use client";

import { AIChat } from "@/core/llm/components/Chat";
import { Header } from "@/components/nav/header";

export function ChatView() {
    return (
        <div className="flex flex-col h-screen">
            <Header />
            <div className="flex-1 overflow-hidden min-h-0">
                <AIChat />
            </div>
        </div>
    );
}
