"use client";

import {type ComponentProps, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState} from "react";
import {AnimatePresence, motion} from "motion/react";
import {ChevronRight, Download, Trash2} from "lucide-react";
import {useTheme} from "next-themes";
import {useAPIKeyStore} from "@/features/llm/stores/APIKeyStore";
import {ScrollArea} from "@/components/ui/scroll-area";
import {FluidHoverHighlight} from "@/components/fluid-hover-highlight";
import {useFluidHover, useRegisterFluidHoverItem} from "@/hooks/use-fluid-hover";
import {SimpleFooter} from "@/components/nav/Footer";
import {SidebarTrigger, useSidebar} from "@/components/ui/sidebar";
import {PageShell} from "@/features/content/views/ContentShell";
import {Button} from "@/components/ui/button";
import {StableLabel} from "@/features/board/components/access/StableLabel";
import {useConfirmClick} from "@/features/board/hooks/useConfirmClick";
import {PageSidebar} from "@/features/content/components/ContentSidebar";
import type {ContentPage, ContentSection} from "@/features/content/content";
import {AUTH_COOKIE, ONBOARDING_COOKIE} from "@/features/auth/auth.constants";
import {deleteAllLocalData, STORAGE_KEYS} from "@/lib/storageKeys";
import {spring} from "@/lib/springs";
import {fontWeights} from "@/lib/font-weight";
import {cn} from "@/lib/utils";
import {useMounted} from "@/hooks/useMounted";
import {useNotification} from "@/hooks/useNotification";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import {useSettingsStore} from "@/features/settings/stores/SettingsStore";
import {useAccount} from "@/features/auth/hooks/useAccount";
import {useOnboardingStore} from "@/features/user/stores/OnboardingStore";
import {loadProfileDraft, saveProfile} from "@/features/user/onboarding/commitOnboarding";
import Step1About from "@/features/user/onboarding/components/Step1About";
import Step2Body from "@/features/user/onboarding/components/Step2Body";
import Step3Goals from "@/features/user/onboarding/components/Step3Goals";
import Step4City from "@/features/user/onboarding/components/Step4City";
import {typeClass} from "@/lib/type-scale";

const SECTIONS = [
    { id: "about", step: "1" },
    { id: "body", step: "2" },
    { id: "goals", step: "3" },
    { id: "shopping", step: "4" },
] as const;

// every entry nutree stores on this device and where it lives, in the groups and order of the privacy page's storage tables.
const DATA_GROUPS = [
    { id: "required", entries: [
        { key: AUTH_COOKIE, storedIn: "protected" },
        { key: ONBOARDING_COOKIE, storedIn: "cookie" },
        { key: STORAGE_KEYS.consent, storedIn: "local" },
        { key: STORAGE_KEYS.boardRoleChanged, storedIn: "session" },
    ] },
    { id: "settings", entries: [
        { key: STORAGE_KEYS.language, storedIn: "cookie" },
        { key: STORAGE_KEYS.theme, storedIn: "local" },
    ] },
    { id: "local", entries: [
        { key: STORAGE_KEYS.settings, storedIn: "local" },
        { key: STORAGE_KEYS.user, storedIn: "local" },
        { key: STORAGE_KEYS.map, storedIn: "local" },
        { key: STORAGE_KEYS.apiKeys, storedIn: "local" },
        { key: STORAGE_KEYS.chat, storedIn: "local" },
        { key: STORAGE_KEYS.recipes, storedIn: "local" },
        { key: STORAGE_KEYS.modelStats, storedIn: "local" },
    ] },
] as const;

// entries whose texts are shortened on the page and in the download.
const SECRET_KEYS: string[] = [STORAGE_KEYS.apiKeys];

type DataGroup = typeof DATA_GROUPS[number];
type DataEntry = DataGroup["entries"][number];

const AUTOSAVE_DELAY = 3000;

type SectionId = typeof SECTIONS[number]["id"];
type ValidateRef = ComponentProps<typeof Step2Body>["validateRef"];

// one numbered sidebar row for a section of the profile or your-data page.
function sidebarSection(id: string, index: number, title: string): ContentSection {
    return { id, number: (index + 1) + ".", title, body: "", sections: [] };
}

// the profile and your-data pages as sidebar pages, so they share one sidebar like the legal pages.
function useProfilePages(): ContentPage[] {
    const { translations } = useTranslation("onboarding");

    return useMemo(() => {
        const steps = translations.onboarding?.steps;
        const yourData = translations.onboarding?.yourData;

        const profile = {
            slug: "your-profile",
            title: translations.onboarding?.profile?.title ?? "",
            subtitle: "",
            sections: SECTIONS.map((section, index) => sidebarSection(section.id, index, steps?.[section.step] ?? ""))
        };

        const data = {
            slug: "your-data",
            title: yourData?.title ?? "",
            subtitle: "",
            sections: DATA_GROUPS.map((group, index) => sidebarSection(group.id, index, yourData?.sections?.[group.id]?.title ?? ""))
        };

        return [profile, data];
    }, [translations]);
}

// the profile and your-data pages in the content pages' frame, with their shared sidebar.
function ProfileFrame({ current, children }: { current: string, children: ReactNode }) {
    const pages = useProfilePages();

    return (
        <PageShell sidebar={<PageSidebar pages={pages} current={current}></PageSidebar>}>
            {children}
        </PageShell>
    )
}

// the button that opens the sidebar, shown on small screens or while the sidebar is collapsed, like on the content pages.
function OpenSidebarButton() {
    const { isMobile, open } = useSidebar();
    if (!isMobile && open) return null;

    return <SidebarTrigger className="not-typeset -ml-2 mb-4"></SidebarTrigger>;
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
            className="mt-[var(--typeset-space-section)] max-w-[65ch] scroll-mt-20 last:min-h-[calc(100svh-5rem)]"
        >
            <h2>{title}</h2>
            <div className="not-typeset flex flex-col gap-6">
                {children}
            </div>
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
    const profile = translations.onboarding?.profile;

    return (
        <>
            <div className="max-w-[65ch]">
                <OpenSidebarButton></OpenSidebarButton>
                <h1>{profile?.title}</h1>
                <p className="mt-[var(--typeset-space-heading)]">{profile?.subtitle}</p>
            </div>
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
        </>
    )
}

// the profile page: onboarding's step forms reused for editing, all on one scrolling page next to a numbered sidebar in the same frame as the content pages; the forms render after mount because the profile only lives in this browser, and --background is set to the surface so the ff slider's bg-background label masks blend in.
export default function ProfileView({ accountName }: { accountName: string }) {
    const mounted = useMounted();

    return (
        <ProfileFrame current="your-profile">
            {mounted && (
                <article className="typeset content-article w-full px-4 pt-8 pb-8 [--background:var(--surface-2)] md:px-10 md:pt-12 md:pb-12">
                    <ProfileForms accountName={accountName}></ProfileForms>
                    <SimpleFooter className="mt-16"></SimpleFooter>
                </article>
            )}
        </ProfileFrame>
    )
}

// returns a cookie's value, or null if it isn't set.
function readCookie(name: string): string | null {
    const prefix = name + "=";

    for (const cookie of document.cookie.split("; ")) {
        if (cookie.startsWith(prefix)) return decodeURIComponent(cookie.slice(prefix.length));
    }

    return null;
}

// returns what is stored under an entry's key, or null if nothing is stored there.
function readStored(entry: DataEntry): string | null {
    try {
        if (entry.storedIn === "cookie") return readCookie(entry.key);
        if (entry.storedIn === "local") return localStorage.getItem(entry.key);
        if (entry.storedIn === "session") return sessionStorage.getItem(entry.key);
    } catch (error) {
        console.warn("[YourData] Failed to read " + entry.key + ":", error);
    }

    return null;
}

// returns the parsed json, or the text itself if it isn't json.
function parseJson(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

// shortens a secret to its first and last four characters.
function maskSecret(secret: string): string {
    if (secret.length <= 8) return "••••";

    return secret.slice(0, 4) + "••••" + secret.slice(-4);
}

// shortens every text inside a value and keeps its shape.
function maskTexts(value: unknown): unknown {
    if (typeof value === "string") return maskSecret(value);
    if (Array.isArray(value)) return value.map(maskTexts);
    if (value === null || typeof value !== "object") return value;

    const masked: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) masked[key] = maskTexts(inner);

    return masked;
}

// reads every readable entry on this device, with null for the ones that aren't stored.
function readAllValues(): Record<string, unknown> {
    const values: Record<string, unknown> = {};

    for (const group of DATA_GROUPS) {
        for (const entry of group.entries) {
            if (entry.storedIn === "protected") continue;

            const stored = readStored(entry);
            if (stored === null) {
                values[entry.key] = null;
                continue;
            }

            const value = parseJson(stored);
            values[entry.key] = SECRET_KEYS.includes(entry.key) ? maskTexts(value) : value;
        }
    }

    return values;
}

// formats a value for reading: json indented by two spaces, plain text as it is.
function formatValue(value: unknown): string {
    if (typeof value === "string") return value;

    return JSON.stringify(value, null, 2);
}

// how long the download file stays available after the click, the delay FileSaver.js uses so slower browsers can still fetch it.
const RELEASE_DELAY = 40_000;

// returns today's date in the browser's time zone as year-month-day.
function localDate(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return now.getFullYear() + "-" + month + "-" + day;
}

// saves the values as a json file named after today's date.
function downloadValues(values: Record<string, unknown>) {
    const today = localDate();
    const file = new Blob([JSON.stringify(values, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);

    const link = document.createElement("a");
    link.href = url;
    link.download = "nutree-data-" + today + ".json";
    document.body.append(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), RELEASE_DELAY);
}

type EntryStatus = "protected" | "stored" | "notStored";

// returns which status an entry shows; the protected login cookie counts as stored only while signed in.
function statusOf(entry: DataEntry, value: unknown, signedIn: boolean): EntryStatus {
    if (entry.storedIn === "protected") return signedIn ? "protected" : "notStored";

    return value === null ? "notStored" : "stored";
}

const isDisabledRow = (element: HTMLElement) => element.hasAttribute("disabled");

// the ff accordion's fade timings, so a value fades ahead of its height instead of being cut by the edge.
const VALUE_FADE = {
    in: { duration: 0.06 },
    out: { duration: 0.04 },
} as const;

interface DataEntryRowProps {
    entry: DataEntry
    value: unknown
    status: EntryStatus
    index: number
    registerItem: (index: number, element: HTMLElement | null) => void
    measureItems: () => void
}

// one stored entry: its name, purpose and status, opening to the exact stored value; entries with nothing to show can't be opened.
function DataEntryRow({ entry, value, status, index, registerItem, measureItems }: DataEntryRowProps) {
    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.yourData;
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const ref = useRef<HTMLButtonElement>(null);
    useRegisterFluidHoverItem(registerItem, index, ref);

    const canOpen = status === "stored";
    const isEmpty = status === "notStored";
    const expanded = open && canOpen;

    return (
        <li>
            <button
                ref={ref}
                type="button"
                disabled={!canOpen}
                aria-expanded={canOpen ? expanded : undefined}
                aria-controls={canOpen ? panelId : undefined}
                onClick={() => setOpen(!expanded)}
                className="relative flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
                <motion.span
                    aria-hidden="true"
                    animate={{ rotate: expanded ? 90 : 0 }}
                    transition={spring.fast}
                    className={cn("mt-0.5 grid size-4 shrink-0 place-items-center text-muted-foreground", !canOpen && "invisible")}
                >
                    <ChevronRight className="size-4" />
                </motion.span>

                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                        <code className={cn(typeClass("body"), "grid min-w-0 font-mono", isEmpty ? "text-muted-foreground" : "text-foreground")}>
                            <span
                                className="col-start-1 row-start-1 truncate transition-[font-variation-settings] duration-80"
                                style={{ fontVariationSettings: expanded ? fontWeights.semibold : fontWeights.normal }}
                            >
                                {entry.key}
                            </span>
                            <span aria-hidden="true" className="invisible col-start-1 row-start-1 truncate" style={{ fontVariationSettings: fontWeights.semibold }}>
                                {entry.key}
                            </span>
                        </code>
                        <span className={cn(typeClass("caption"), "flex shrink-0 items-center gap-1.5", isEmpty ? "text-muted-foreground" : "text-foreground")}>
                            <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", isEmpty ? "bg-muted-foreground/45 dark:bg-muted-foreground" : "bg-[var(--green-400)] dark:bg-brand")} />
                            {t?.status?.[status]}
                        </span>
                    </span>
                    <span className={cn(typeClass("caption"), "text-muted-foreground")}>{t?.purposes?.[entry.key]}</span>
                </span>
            </button>

            <AnimatePresence initial={false}>
                {expanded && (
                    <motion.div
                        key="value"
                        id={panelId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1, transition: { height: spring.fast, opacity: VALUE_FADE.in } }}
                        exit={{ height: 0, opacity: 0, transition: { height: spring.fast.exit, opacity: VALUE_FADE.out } }}
                        onUpdate={measureItems}
                        className="overflow-hidden"
                    >
                        <div className="pr-3 pb-2 pl-9">
                            <ScrollArea className="rounded-lg bg-muted/50" viewportClassName="scroll-fade max-h-72 [&>div]:block!">
                                <pre className={cn(typeClass("caption"), "m-0 p-3 font-mono break-all whitespace-pre-wrap text-foreground")}>
                                    {formatValue(value)}
                                </pre>
                            </ScrollArea>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </li>
    )
}

// the entries of one group under one fluid hover highlight; on wider screens the chevrons hang into the margin so the names line up with the text.
function DataList({ group, values, signedIn }: { group: DataGroup, values: Record<string, unknown>, signedIn: boolean }) {
    const listRef = useRef<HTMLUListElement>(null);
    const hover = useFluidHover(listRef, { isItemDisabled: isDisabledRow, gapClick: false });

    return (
        <ul ref={listRef} {...hover.handlers} className="not-typeset relative mt-4 -mx-3 flex flex-col md:-ml-9">
            <FluidHoverHighlight hover={hover} className="rounded-lg" />
            {group.entries.map((entry, index) => (
                <DataEntryRow
                    key={entry.key}
                    entry={entry}
                    value={values[entry.key] ?? null}
                    status={statusOf(entry, values[entry.key] ?? null, signedIn)}
                    index={index}
                    registerItem={hover.registerItem}
                    measureItems={hover.measureItems}
                />
            ))}
        </ul>
    )
}

// one group of stored entries as a numbered section, set like a content page section.
function DataSection({ group, index, values, signedIn, className, children }: { group: DataGroup, index: number, values: Record<string, unknown>, signedIn: boolean, className?: string, children?: ReactNode }) {
    const { translations } = useTranslation("onboarding");
    const section = translations.onboarding?.yourData?.sections?.[group.id];

    return (
        <section id={group.id} className={cn("mt-[var(--typeset-space-section)] scroll-mt-20", className)}>
            <h2>{index + 1}. {section?.title}</h2>
            <p>{section?.description}</p>

            <DataList group={group} values={values} signedIn={signedIn} />

            {children}
        </section>
    )
}

// the button that deletes the settings and local storage entries, armed by a first click.
function DeleteAllLocalData() {
    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.yourData?.deleteAll;
    const { armed, confirmClick } = useConfirmClick();

    const onClick = () => {
        if (confirmClick("deleteAll")) deleteAllLocalData();
    }

    return (
        <div className="not-typeset mt-[var(--typeset-space-subsection)] flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-lg bg-muted/50 p-4">
            <div className="flex flex-col gap-2">
                <p className="text-xs font-medium text-foreground">{t?.title}</p>
                <p className="text-xs text-muted-foreground">{t?.description}</p>
            </div>

            <Button
                size="sm"
                variant="outline"
                className="h-9 text-destructive hover:text-destructive dark:text-brand-red dark:hover:text-brand-red"
                onClick={onClick}
            >
                <Trash2 className="size-4" />
                <StableLabel labels={[t?.submit ?? "", t?.confirm ?? ""]} active={armed ? 1 : 0} />
            </Button>
        </div>
    )
}

// the stored values, read again whenever settings, api keys or the theme change on this page, or anything changes in another tab.
function useStoredValues(): Record<string, unknown> {
    const [values, setValues] = useState(readAllValues);
    const { theme } = useTheme();
    const [seenTheme, setSeenTheme] = useState(theme);

    if (theme !== seenTheme) {
        setSeenTheme(theme);
        setValues(readAllValues());
    }

    useEffect(() => {
        const reread = () => setValues(readAllValues());
        const rereadAfterWrite = () => queueMicrotask(reread);

        const unsubscribeSettings = useSettingsStore.subscribe(rereadAfterWrite);
        const unsubscribeKeys = useAPIKeyStore.subscribe(rereadAfterWrite);
        window.addEventListener("storage", reread);

        return () => {
            unsubscribeSettings();
            unsubscribeKeys();
            window.removeEventListener("storage", reread);
        };
    }, []);

    return values;
}

// the page body: the values are read when it mounts, so the page appears complete at once.
function YourDataContent({ signedIn }: { signedIn: boolean }) {
    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.yourData;
    const values = useStoredValues();
    const lastIndex = DATA_GROUPS.length - 1;

    return (
        <article
            className="typeset content-article w-full px-4 pt-8 pb-8 md:px-10 md:pt-12 md:pb-12"
        >
            <div className="max-w-[65ch]">
                <OpenSidebarButton></OpenSidebarButton>
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                    <h1>{t?.title}</h1>

                    <Button size="sm" variant="outline" className="mt-0 h-9" onClick={() => downloadValues(values)}>
                        <Download className="size-4" />
                        {t?.download}
                    </Button>
                </div>
                <p className="mt-[var(--typeset-space-heading)]">{t?.subtitle}</p>

                {DATA_GROUPS.map((group, index) => (
                    <DataSection
                        key={group.id}
                        group={group}
                        index={index}
                        values={values}
                        signedIn={signedIn}
                        className={index === lastIndex ? "min-h-[calc(100svh-5rem)]" : undefined}
                    >
                        {index === lastIndex && <DeleteAllLocalData />}
                    </DataSection>
                ))}
            </div>

            <SimpleFooter className="mt-16" />
        </article>
    )
}

// the your-data page: every entry nutree stores on this device with its exact value, grouped like the privacy page's storage tables.
export function YourDataView({ signedIn }: { signedIn: boolean }) {
    const mounted = useMounted();

    return (
        <ProfileFrame current="your-data">
            {mounted && <YourDataContent signedIn={signedIn} />}
        </ProfileFrame>
    )
}
