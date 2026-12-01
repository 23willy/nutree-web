"use client";

import type { ReactNode } from "react";
import { Header } from "@/components/nav/Header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ContentSidebar } from "@/features/content/components/ContentSidebar";
import type { ContentGroup } from "@/features/content/content";
import { useRoutePathname } from "@/features/settings/hooks/useTranslation";

// the frame around every sidebar page: global header on top, the sidebar column on surface-0 beside the page on surface-2.
export function PageShell({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
    return (
        <div className="flex min-h-svh flex-col bg-surface-2">
            <Header></Header>

            <SidebarProvider persist={false} className="min-h-0 flex-1">
                {sidebar}
                <SidebarInset className="bg-surface-2">{children}</SidebarInset>
            </SidebarProvider>
        </div>
    );
}

// frame shared by every content page, mounted once by the (content) layout so the sidebar survives page switches; the pathname picks the current page and its group.
export default function ContentShell({ groups, children }: { groups: ContentGroup[]; children: ReactNode }) {
    const current = useRoutePathname().slice(1);
    const group = groups.find((candidate) => candidate.pages.some((page) => page.slug === current));

    return (
        <PageShell sidebar={group && <ContentSidebar pages={group.pages} current={current}></ContentSidebar>}>
            {children}
        </PageShell>
    );
}
