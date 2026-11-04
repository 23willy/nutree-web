"use client";

import {type ComponentProps, type ReactNode, useCallback, useEffect, useRef, useState} from "react";
import {Header} from "@/components/nav/header";
import {SimpleFooter} from "@/components/nav/Footer";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider
} from "@/components/ui/sidebar";
import Link from "next/link";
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

const AUTOSAVE_DELAY = 3000;

type SectionId = typeof SECTIONS[number]["id"];
type ValidateRef = ComponentProps<typeof Step2Body>["validateRef"];

// a "Profile" title row with the numbered sections 1–4 under it on the guide line, like a content page in its sidebar: a click scrolls to the section, the one in view carries the highlight (the first until the forms are there).
function ProfileSidebar() {
    const { active, scrollToSection } = useSectionNav(SECTION_IDS);

    const { translations } = useTranslation("onboarding");
    const steps = translations.onboarding?.steps;
    const { translations: common } = useTranslation("common");

    return (
        <Sidebar className="top-14 h-[calc(100svh-3.5rem)] bg-surface-0">
            <SidebarContent>
                <SidebarGroup className="pt-12">
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton render={<Link href="/profile" />}>
                                {common.userMenu?.profile}
                            </SidebarMenuButton>

                            <SidebarMenuSub open>
                                {SECTIONS.map((section, index) => (
                                    <SidebarMenuSubItem key={section.id}>
                                        <SidebarMenuSubButton
                                            href={`#${section.id}`}
                                            isActive={section.id === (active ?? SECTION_IDS[0])}
                                            onClick={(event) => {
                                                event.preventDefault();
                                                scrollToSection(section.id);
                                            }}
                                        >
                                            {index + 1}. {steps?.[section.step]}
                                        </SidebarMenuSubButton>
                                    </SidebarMenuSubItem>
                                ))}
                            </SidebarMenuSub>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    )
}

// one form block with its heading; any typing, click, slider drag or key inside it (portaled popovers included, react bubbles through them) tells the page this section was touched.
function ProfileSection({ id, title, onEdit, children }: { id: SectionId, title: string, onEdit: (id: SectionId) => void, children: ReactNode }) {
    const edit = () => onEdit(id);

    return (
        <section
            id={id}
            onChange={edit}
            onClick={edit}
            onPointerUp={edit}
            onKeyUp={edit}
            className="flex max-w-sm scroll-mt-20 flex-col gap-6 last:min-h-[calc(100svh-5rem)]"
        >
            <h2 className={`${typeClass("title")} font-semibold`}>{title}</h2>
            {children}
        </section>
    )
}

// saves the profile three seconds after the last edit: only touched sections are validated (invalid ones keep their inline error and are skipped), the local stores are written only when the draft really differs from the last save, the account name hits the server only when it changed, and a pending save is flushed when the page unmounts.
function useProfileAutosave(validators: Record<SectionId, ValidateRef>, accountName: string) {
    const { settingSavedNotification } = useNotification();
    const { updateName } = useAccount();
    const { translations } = useTranslation("onboarding");

    const pending = useRef(new Set<SectionId>());
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const lastSaved = useRef(JSON.stringify(useOnboardingStore.getState()));
    const lastName = useRef(useOnboardingStore.getState().name ?? accountName);

    const flush = async (notify: boolean) => {
        clearTimeout(timer.current);
        const sections = [...pending.current];
        pending.current.clear();

        for (const id of sections) await validators[id].current?.();

        const draft = useOnboardingStore.getState();
        const snapshot = JSON.stringify(draft);
        if (snapshot === lastSaved.current) return;

        lastSaved.current = snapshot;
        saveProfile(draft);

        if (draft.name && draft.name !== lastName.current && useSettingsStore.getState().allowServerSync) {
            lastName.current = draft.name;
            updateName(draft.name).catch((error) => console.warn("[Profile] Failed to save account name:", error));
        }

        if (notify) settingSavedNotification(translations.onboarding?.profile?.saved);
    }

    const flushRef = useRef(flush);
    useEffect(() => { flushRef.current = flush });

    const schedule = useCallback((id: SectionId) => {
        pending.current.add(id);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => void flushRef.current(true), AUTOSAVE_DELAY);
    }, []);

    useEffect(() => useOnboardingStore.subscribe((state, prev) => {
        if (state.userLocation !== prev.userLocation || state.radius !== prev.radius) schedule("shopping");
    }), [schedule]);

    useEffect(() => () => {
        if (pending.current.size) void flushRef.current(false);
    }, []);

    return schedule;
}

// fills the edit copy from the saved profile before any step reads its start values from it, then lists all four forms on one page, numbered like the sidebar and saved automatically; the last one is at least a screen tall so every section can scroll up to the header.
function ProfileForms({ accountName }: { accountName: string }) {

    useState(loadProfileDraft);

    const about: ValidateRef = useRef(null);
    const body: ValidateRef = useRef(null);
    const goals: ValidateRef = useRef(null);
    const shopping: ValidateRef = useRef(null);
    const onEdit = useProfileAutosave({ about, body, goals, shopping }, accountName);

    const { translations } = useTranslation("onboarding");
    const steps = translations.onboarding?.steps;

    return (
        <div className="flex flex-col gap-16">
            <ProfileSection id="about" title={`1. ${steps?.["1"] ?? ""}`} onEdit={onEdit}>
                <Step1About validateRef={about} accountName={accountName} />
            </ProfileSection>
            <ProfileSection id="body" title={`2. ${steps?.["2"] ?? ""}`} onEdit={onEdit}>
                <Step2Body validateRef={body} />
            </ProfileSection>
            <ProfileSection id="goals" title={`3. ${steps?.["3"] ?? ""}`} onEdit={onEdit}>
                <Step3Goals validateRef={goals} />
            </ProfileSection>
            <ProfileSection id="shopping" title={`4. ${steps?.["4"] ?? ""}`} onEdit={onEdit}>
                <Step4City validateRef={shopping} />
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
                    {mounted && (
                        <>
                            <ProfileForms accountName={accountName} />
                            <SimpleFooter className="mt-16" />
                        </>
                    )}
                </SidebarInset>
            </SidebarProvider>
        </div>
    )
}
