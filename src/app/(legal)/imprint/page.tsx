"use client";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/ui/app-sidebar";
import ImprintContent from "@/components/ImprintContent";
import { useTranslation } from "@/settings/hooks/useTranslation";

import sidebarData from "@/data/views/imprint/sidebar.json";
import breadcrumbData from "@/data/views/imprint/breadcrumb.json";

export default function ImprintPage() {
    const { t } = useTranslation("imprint");

    const resolvedBreadcrumb = {
        homeLabel: t("legal.imprint.breadcrumb.home"),
        homeHref: breadcrumbData.homeHref,
        currentPageLabel: t("legal.imprint.breadcrumb.currentPage"),
    };

    const resolvedSidebar = {
        label: t("legal.imprint.sidebar.groupLabel"),
        sections: sidebarData.sections.map((section) => ({
            ...section,
            label: t("legal.imprint.sidebar.sectionLabel"),
            items: section.items.map((item) => ({
                ...item,
                label: t(`legal.imprint.sidebar.items.${item.id.replace("#", "")}`),
            })),
        })),
    };

    return (
        <div>
            <SidebarProvider>
                <AppSidebar data={resolvedSidebar} breadcrumb={resolvedBreadcrumb} />
                <ImprintContent />
            </SidebarProvider>
        </div>
    );
}