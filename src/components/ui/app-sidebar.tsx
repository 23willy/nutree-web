"use client";

import React from "react";

import {
    Sidebar,
    SidebarContent, SidebarGroup,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem
} from "@/components/ui/sidebar";

import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList, BreadcrumbPage,
    BreadcrumbSeparator
} from "@/components/ui/breadcrumb";

import gsap from "gsap";

import { ScrollToPlugin } from "gsap/ScrollToPlugin";

import DisplayModeSwitch from "@/settings/components/DisplayModeSwitch";


interface NavItem {
    label: string;
    id: string;
    href?: string;
    isActive?: boolean;
    subItems?: NavSubItem[];
}

interface NavSubItem {
    label: string;
    id?: string;
    href?: string;
}

interface SidebarData {
    label: string;
    sections: NavSection[];
}

interface NavSection {
    label: string;
    items: NavItem[];
}

interface BreadcrumbData {
    homeLabel: string;
    homeHref?: string;
    currentPageLabel?: string;
}

interface AppSidebarProps {
    data: SidebarData;
    breadcrumb?: BreadcrumbData;
    children?: React.ReactNode;
}

gsap.registerPlugin(ScrollToPlugin);

export function AppSidebar(
    {
        data,
        breadcrumb = {
            homeLabel: "Home",
            homeHref: "/",
            currentPageLabel: "Current Page"
        }
    }: AppSidebarProps) {

    const handleSectionTitleClick = (e: React.MouseEvent, sectionId: string) => {

        e.preventDefault();

        const targetElement = document.getElementById(sectionId);

        if(!targetElement) {
            return;
        }

        // stop any running scroll to (even runs after not visually noticeable in most cases lol)
        gsap.killTweensOf(window, "scrollTo");

        gsap.to(window, {
            duration: 1,
            scrollTo: {
                y: sectionId,
                offsetY: 180
            },
            ease: "ease2.inOut",
        });
        console.log("[AppSidebar] Trying to scroll to:", sectionId);
    }


    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <div>
                                <Breadcrumb>
                                    <BreadcrumbList>
                                        <BreadcrumbItem>
                                            <BreadcrumbLink href={breadcrumb.homeHref}>{breadcrumb.homeLabel}</BreadcrumbLink>
                                        </BreadcrumbItem>
                                        <BreadcrumbSeparator/>
                                        <BreadcrumbPage>{breadcrumb.currentPageLabel}</BreadcrumbPage>
                                    </BreadcrumbList>
                                </Breadcrumb>
                            </div>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                <SidebarGroup>
                    <SidebarMenu>
                        {data.sections.map((item) => (
                            <SidebarMenuItem key={item.label}>
                                <SidebarMenuButton asChild>
                                    <a className="font-medium">
                                        {item.label}
                                    </a>
                                </SidebarMenuButton>
                                {item.items?.length ? (
                                    <SidebarMenuSub>
                                        {item.items.map((subItem) => (
                                            <SidebarMenuSubItem key={subItem.label}>
                                                <SidebarMenuSubButton
                                                    asChild isActive={subItem.isActive}
                                                    onClick={(e) => handleSectionTitleClick(e, subItem.id)}
                                                >
                                                    <a href={subItem.href}>{subItem.label}</a>
                                                </SidebarMenuSubButton>
                                            </SidebarMenuSubItem>
                                        ))}
                                    </SidebarMenuSub>
                                ) : null}
                            </SidebarMenuItem>
                        ))}

                        <DisplayModeSwitch>

                        </DisplayModeSwitch>

                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    )
}