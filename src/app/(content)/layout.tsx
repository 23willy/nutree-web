import type { ReactNode } from "react";
import ContentShell from "@/core/content/views/ContentShell";
import { loadContentIndex } from "@/core/content/content.server";

export default async function ContentLayout({ children }: { children: ReactNode }) {
    return <ContentShell groups={await loadContentIndex()}>{children}</ContentShell>;
}
