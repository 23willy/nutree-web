import React from "react";
import { Header } from "@/components/nav/header";

export default function BoardLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <Header />
            <div className="relative overflow-hidden" style={{ height: "calc(100vh - 3.5rem)" }}>
                {children}
            </div>
        </>
    );
}