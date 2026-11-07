"use client";

import type { ReactNode } from "react";
import { Header } from "@/components/nav/header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ContentSidebar } from "@/core/content/components/ContentSidebar";
import type { ContentGroup } from "@/core/content/content";
import { useRoutePathname } from "@/core/settings/hooks/useTranslation";

// frame shared by every content page, mounted once by the (content) layout so the sidebar survives page switches: global header on top, the current page's group in the sidebar column on surface-0 beside the page on surface-2, the pathname picks the current page.
export default function ContentShell({ groups, children }: { groups: ContentGroup[]; children: ReactNode }) {
    const current = useRoutePathname().slice(1);
    const group = groups.find((candidate) => candidate.pages.some((page) => page.slug === current));

    return (
        <div className="flex min-h-svh flex-col bg-surface-2">
            <Header />

            <SidebarProvider persist={false} className="min-h-0 flex-1">
                {group && <ContentSidebar pages={group.pages} current={current} />}
                <SidebarInset className="bg-surface-2">{children}</SidebarInset>
            </SidebarProvider>
        </div>
    );
}
