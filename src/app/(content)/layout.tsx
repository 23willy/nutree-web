import type { ReactNode } from "react";
import ContentShell from "@/core/content/views/ContentShell";
import { loadContentGroups } from "@/core/content/content.server";

export default async function ContentLayout({ children }: { children: ReactNode }) {
    return <ContentShell groups={await loadContentGroups()}>{children}</ContentShell>;
}
