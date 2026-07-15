"use client";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/nav/app-sidebar";
import TermsOfServiceView from "@/core/legal/views/TermsOfServiceView";
import { useTranslation } from "@/core/settings/hooks/useTranslation";

import sidebarData from "@/data/views/terms-of-service/sidebar.json";
import breadcrumbData from "@/data/views/terms-of-service/breadcrumb.json";

export default function TermsOfServicePage() {
    const { t } = useTranslation("termsOfService");

    const resolvedBreadcrumb = {
        homeLabel: t("legal.termsOfService.breadcrumb.home"),
        homeHref: breadcrumbData.homeHref,
        currentPageLabel: t("legal.termsOfService.breadcrumb.currentPage"),
    };

    const resolvedSidebar = {
        label: t("legal.termsOfService.sidebar.groupLabel"),
        sections: sidebarData.sections.map((section) => ({
            ...section,
            label: t("legal.termsOfService.sidebar.sectionLabel"),
            items: section.items.map((item) => ({
                ...item,
                label: t(`legal.termsOfService.sidebar.items.${item.id.replace("#", "")}`),
            })),
        })),
    };

    return (
        <div>
            <SidebarProvider>
                <AppSidebar data={resolvedSidebar} breadcrumb={resolvedBreadcrumb} />
                <TermsOfServiceView />
            </SidebarProvider>
        </div>
    );
}