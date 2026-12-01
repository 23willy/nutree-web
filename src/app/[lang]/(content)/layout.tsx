import type { ReactNode } from "react";
import ContentShell from "@/features/content/views/ContentShell";
import { loadContentIndex } from "@/features/content/content.server";

export default async function ContentLayout({ children }: { children: ReactNode }) {
    return <ContentShell groups={await loadContentIndex()}>{children}</ContentShell>;
}
