import React from "react";

export default function BoardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="relative h-screen overflow-hidden">
            {children}
        </div>
    );
}