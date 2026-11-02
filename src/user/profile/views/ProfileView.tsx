"use client";

import {type ComponentProps, type ReactNode, useRef, useState} from "react";
import {Header} from "@/components/nav/header";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider
} from "@/components/ui/sidebar";
import {Button} from "@/components/ui/fluid-button";
import {useMounted} from "@/hooks/useMounted";
import {useNotification} from "@/hooks/useNotification";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import {useSettingsStore} from "@/core/settings/stores/SettingsStore";
import {useAccount} from "@/core/auth/hooks/useAccount";
import {useSectionNav} from "@/core/content/components/ContentSidebar";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {loadProfileDraft, saveProfile} from "@/user/onboarding/commitOnboarding";
import Step1About from "@/user/onboarding/Step1About";
import Step2Body from "@/user/onboarding/Step2Body";
import Step3Goals from "@/user/onboarding/Step3Goals";
import Step4City from "@/user/onboarding/Step4City";
import {typeClass} from "@/lib/type-scale";

const SECTIONS = [
    { id: "about", step: "1" },
    { id: "body", step: "2" },
    { id: "goals", step: "3" },
    { id: "shopping", step: "4" },
] as const;

const SECTION_IDS: string[] = SECTIONS.map((section) => section.id);

type SectionId = typeof SECTIONS[number]["id"];
type ValidateRef = ComponentProps<typeof Step2Body>["validateRef"];

// numbered rows 1–4 like the content pages: a click scrolls to the section, the one in view carries the highlight (the first until the forms are there).
function ProfileSidebar() {
    const { active, scrollToSection } = useSectionNav(SECTION_IDS);

    const { translations } = useTranslation("onboarding");
    const steps = translations.onboarding?.steps;

    return (
        <Sidebar className="top-14 h-[calc(100svh-3.5rem)] bg-surface-0">
            <SidebarContent>
                <SidebarGroup className="pt-12">
                    <SidebarMenu>
                        {SECTIONS.map((section, index) => (
                            <SidebarMenuItem key={section.id}>
                                <SidebarMenuButton
                                    render={<a href={`#${section.id}`} />}
                                    isActive={section.id === (active ?? SECTION_IDS[0])}
                                    onClick={(event) => {
                                        event.preventDefault();
                                        scrollToSection(section.id);
                                    }}
                                >
                                    {index + 1}. {steps?.[section.step]}
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    )
}

function ProfileSection({ id, title, children }: { id: SectionId, title: string, children: (ref: ValidateRef) => ReactNode }) {
    const validateRef = useRef<(() => Promise<boolean>) | null>(null);
    const sectionRef = useRef<HTMLElement>(null);

    const { translations } = useTranslation("onboarding");
    const { settingSavedNotification } = useNotification();
    const { updateName } = useAccount();

    const save = async () => {
        const valid = await validateRef.current?.();

        if (!valid) {
            requestAnimationFrame(() => {
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                sectionRef.current?.querySelector('[data-slot="field-error"]')?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
            });
            return;
        }

        const draft = useOnboardingStore.getState();
        saveProfile(draft);

        if (id === "about" && draft.name && useSettingsStore.getState().allowServerSync) {
            updateName(draft.name).catch((error) => console.warn("[Profile] Failed to save account name:", error));
        }

        settingSavedNotification();
    }

    return (
        <section ref={sectionRef} id={id} className="flex max-w-sm scroll-mt-20 flex-col gap-6 last:min-h-[calc(100svh-5rem)]">
            <h2 className={`${typeClass("title")} font-semibold`}>{title}</h2>
            {children(validateRef)}
            <Button variant="tertiary" onClick={save}>
                {translations.onboarding?.profile?.save}
            </Button>
        </section>
    )
}

// fills the edit copy from the saved profile before any step reads its start values from it, then lists all four forms on one page, numbered like the sidebar; the last one is at least a screen tall so every section can scroll up to the header.
function ProfileForms({ accountName }: { accountName: string }) {

    useState(loadProfileDraft);

    const { translations } = useTranslation("onboarding");
    const steps = translations.onboarding?.steps;

    return (
        <div className="flex flex-col gap-16">
            <ProfileSection id="about" title={`1. ${steps?.["1"] ?? ""}`}>
                {(ref) => <Step1About validateRef={ref} accountName={accountName} />}
            </ProfileSection>
            <ProfileSection id="body" title={`2. ${steps?.["2"] ?? ""}`}>
                {(ref) => <Step2Body validateRef={ref} />}
            </ProfileSection>
            <ProfileSection id="goals" title={`3. ${steps?.["3"] ?? ""}`}>
                {(ref) => <Step3Goals validateRef={ref} />}
            </ProfileSection>
            <ProfileSection id="shopping" title={`4. ${steps?.["4"] ?? ""}`}>
                {(ref) => <Step4City validateRef={ref} />}
            </ProfileSection>
        </div>
    )
}

// the profile page: onboarding's step forms reused for editing, all on one scrolling page next to a numbered sidebar in the same frame as the content pages; the forms render after mount because the profile only lives in this browser, and --background is set to the surface so the ff slider's bg-background label masks blend in.
export default function ProfileView({ accountName }: { accountName: string }) {
    const mounted = useMounted();

    return (
        <div className="flex min-h-svh flex-col bg-surface-2">
            <Header />

            <SidebarProvider persist={false} className="min-h-0 flex-1">
                <ProfileSidebar />

                <SidebarInset className="bg-surface-2 px-4 pt-8 pb-12 [--background:var(--surface-2)] md:px-10 md:pt-12">
                    {mounted && <ProfileForms accountName={accountName} />}
                </SidebarInset>
            </SidebarProvider>
        </div>
    )
}
