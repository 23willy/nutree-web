import React from "react";
import { Header } from "@/components/nav/Header";

// board pages fill exactly one screen: the header takes its own height and the board gets the rest, so the page itself never scrolls
export default function BoardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex h-dvh flex-col">
            <Header />
            <div className="relative min-h-0 flex-1 overflow-hidden">
                {children}
            </div>
        </div>
    );
}
