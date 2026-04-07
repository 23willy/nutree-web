"use client";

import React from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import {
    Select,
    SelectContent,
    SelectGroup, SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

import {getEffectiveDisplayModeBool, LANGUAGES, useSettingsStore} from "@/settings/stores/SettingsStore";

import {
    ChartNoAxesColumn,
    ChartNoAxesColumnIncreasing,
    ArchiveX,
    ArchiveRestore,
    ServerOff,
    Server,
    MoonStar,
    ExternalLink,
    Sun,
    Eye,
    EyeOff,
    Settings,
    Lock,
} from 'lucide-react';

import {getIconElementType} from "@/utils/IconHelper";

import {Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList} from "@/components/ui/command";
import {InteractiveIcon} from "@/components/InteractiveIcon";
import {useDisplayMode} from "@/settings/hooks/useDisplayMode";
import {useState} from "react";
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle} from "@/components/ui/empty";
import {Input} from "@/components/ui/input";
import {Field, FieldDescription} from "@/components/ui/field";

import {detectProvider} from "@/core/llm/utils/detectProvider";
import {useAPIKey} from "@/core/llm/hooks/useAPIKey";
import {LLMProvider} from "@/core/llm/types/providers";
import {useAPIKeySyncWithPermissions} from "@/core/llm/stores/APIKeyStore";

import {useNotification} from "@/hooks/useNotification";
import {validateApiKey} from "@/core/llm/utils/validateApiKey";
import { cn } from "@/lib/utils";
import ShinyText from "@/components/ui/ShinyText";

type Language = (typeof LANGUAGES)[number]['value'];

// ─── Shared layout primitives ────────────────────────────────────────────────

function SettingsIconBox({
    children,
    active = false,
    className,
}: {
    children: React.ReactNode;
    active?: boolean;
    className?: string;
}) {
    const isDark = useSettingsStore((s) => s.selectedDisplayMode) === "dark";
    return (
        <div
            className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 [&_svg]:text-inherit!",
                active
                    ? isDark
                        ? "border-primary/20 bg-primary/10 text-primary"
                        : "border-[#16DB65]/30 bg-[#16DB65]/10 text-[#16DB65]"
                    : "border-border/60 bg-muted text-foreground/50",
                className
            )}
        >
            {children}
        </div>
    );
}

function SettingsRowLabel({ children }: { children: React.ReactNode }) {
    return (
        <span className="text-sm font-medium leading-snug text-foreground">
            {children}
        </span>
    );
}

function SettingsRowDescription({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <span
            className={cn(
                "mt-0.5 text-xs leading-relaxed text-muted-foreground/75 line-clamp-3",
                className
            )}
        >
            {children}
        </span>
    );
}

// ─── Toggle row (Privacy group) ───────────────────────────────────────────────

interface SettingsToggleRowProps {
    icon: React.ReactNode;
    label: string;
    description: React.ReactNode;
    active: boolean;
    disabled?: boolean;
    disabledHint?: string;
    onSelect: () => void;
    privacyHref?: string;
}

function SettingsToggleRow({
    icon,
    label,
    description,
    active,
    disabled = false,
    disabledHint,
    onSelect,
    privacyHref,
}: SettingsToggleRowProps) {
    const isDark = useSettingsStore((s) => s.selectedDisplayMode) === "dark";
    const isActive = active && !disabled;

    return (
        <CommandItem
            onSelect={disabled ? undefined : onSelect}
            aria-checked={active}
            aria-disabled={disabled}
            className={cn(
                "group relative cursor-pointer rounded-lg px-3 py-0 my-0.5 transition-all duration-150",
                "data-[selected=true]:bg-accent/40 hover:bg-accent/40",
                disabled && "cursor-default opacity-60"
            )}
        >
            <div className="flex w-full items-center gap-3 py-2.5">
                {/* Icon */}
                <SettingsIconBox active={isActive}>
                    {icon}
                </SettingsIconBox>

                {/* Text */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-center gap-2">
                        {isActive
                            ? <ShinyText text={label} speed={4} pauseOnHover color={isDark ? "#b5b5b5" : "#16DB65"} shineColor={isDark ? "#ffffff" : "#00ffc4"} className="text-sm font-medium leading-snug" />
                            : <SettingsRowLabel>{label}</SettingsRowLabel>
                        }
                        {disabled && disabledHint && (
                            <span className="flex items-center gap-1 rounded-full border border-border/50 bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground/60">
                                <Lock className="size-2.5" strokeWidth={2} />
                                {disabledHint}
                            </span>
                        )}
                    </div>
                    <SettingsRowDescription>
                        {description}
                        {privacyHref && (
                            <a
                                href={privacyHref}
                                className="ml-1.5 inline-flex items-center gap-0.5 underline underline-offset-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 hover:text-foreground"
                                onClick={(e) => e.stopPropagation()}
                            >
                                Learn more
                                <ExternalLink size={9} strokeWidth={1.5} />
                            </a>
                        )}
                    </SettingsRowDescription>
                </div>
            </div>
        </CommandItem>
    );
}

// ─── Control row (Appearance group) ──────────────────────────────────────────

function SettingsControlRow({
    icon,
    label,
    description,
    children,
}: {
    icon: React.ReactNode;
    label: string;
    description: string;
    children: React.ReactNode;
}) {
    return (
        <CommandItem className="group rounded-lg px-3 py-0 my-0.5 data-[selected=true]:bg-accent/40 hover:bg-accent/40 transition-colors duration-150 cursor-default">
            <div className="flex w-full items-start gap-3 py-2.5">
                {/* Icon */}
                <SettingsIconBox className="mt-0.5">
                    {icon}
                </SettingsIconBox>

                {/* Content */}
                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    <div className="flex flex-col">
                        <SettingsRowLabel>{label}</SettingsRowLabel>
                        <SettingsRowDescription>{description}</SettingsRowDescription>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                        {children}
                    </div>
                </div>
            </div>
        </CommandItem>
    );
}

// ─── API key list item ────────────────────────────────────────────────────────

function APIKeyItem({
    provider,
    apiKey,
    validationState,
    onValidate,
}: {
    provider: LLMProvider;
    apiKey: string;
    validationState: "idle" | "loading" | "valid" | "invalid" | undefined;
    onValidate: () => void;
}) {
    const stateLabel =
        validationState === "loading" ? "Validating…"
        : validationState === "valid" ? "✓ Valid"
        : validationState === "invalid" ? "✗ Invalid"
        : "Validate";

    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border/50 bg-muted/30 px-3 py-2.5">
            <div className="flex min-w-0 flex-col">
                <span className="text-xs font-medium text-foreground">{provider}</span>
                <span className="font-mono text-[11px] text-muted-foreground/70 tracking-wide">
                    {apiKey.slice(0, 8)}••••••••
                </span>
            </div>
            <Button
                size="sm"
                variant="outline"
                className="h-7 shrink-0 px-2.5 text-xs"
                disabled={validationState === "loading"}
                onClick={onValidate}
            >
                {stateLabel}
            </Button>
        </div>
    );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function SettingsView() {

    const selectedDisplayMode = useSettingsStore((state) => state.selectedDisplayMode);
    const {setDisplayMode} = useDisplayMode();

    const selectedLanguage = useSettingsStore((state) => state.selectedLanguage as Language);
    const setSelectedLanguage = useSettingsStore((state) => state.setSelectedLanguage);

    const allowOptionalCookiesStartIcon = getIconElementType("cookie-off");
    const allowOptionalCookiesEndIcon = getIconElementType("cookie");

    const setSelectedLanguageStartIcon = getIconElementType("globe")
    const setSelectedLanguageEndIcon = getIconElementType("globe-editing");

    const allowAnalyticsStartIcon = ChartNoAxesColumn;
    const allowAnalyticsEndIcon = ChartNoAxesColumnIncreasing;

    const allowLocalStorageStartIcon = ArchiveX;
    const allowLocalStorageEndIcon = ArchiveRestore;

    const allowServerSyncStartIcon = ServerOff;
    const allowServerSyncEndIcon = Server;

    const hideAPIKeyEntryStartIcon = EyeOff;
    const hideAPIKeyEntryEndIcon = Eye;

    const {
        allowOptionalCookies,
        allowAnalytics,
        allowLocalStorage,
        allowServerSync,
        setAllowOptionalCookies,
        setAllowAnalytics,
        setAllowLocalStorage,
        setAllowServerSync,
    } = useSettingsStore();

    const open = useSettingsStore(state => state.isSettingsDialogOpened);
    const { setSettingsDialogOpened, setSettingsDialogClosed } = useSettingsStore();

    const [languageSelectOpen, setLanguageSelectOpen] = useState(false);

    const [newAPIKey, setNewAPIKey] = useState("");
    const [showAPIKey, setShowAPIKey] = useState(false);

    const { setAPIKey, apiKeys} = useAPIKey();
    const apiKeysItems = Object.entries(apiKeys) as [LLMProvider, string][];

    const [validationStates, setValidationStates] = useState<Record<string, "idle" | "loading" | "valid" | "invalid">>({});

    const handleValidate = async (apiKey: string, provider: LLMProvider) => {
        setValidationStates(prev => ({ ...prev, [provider]: "loading" }));
        const result = await validateApiKey(apiKey);
        apiKeyValidationNotification(result);
        setValidationStates(prev => ({ ...prev, [provider]: result ? "valid" : "invalid" }));
    };

    const { requireLocalStorageNotification, settingSavedNotification, errorNotification, apiKeyValidationNotification } = useNotification();

    useAPIKeySyncWithPermissions();

    // TODO: allow user to access all data stored locally. -> visual interface to view and delete stored data (local storage, cookies, indexedDB, etc.) and provided API keys.

    return (
        <div>
            <Dialog open={open} onOpenChange={(v) => v ? setSettingsDialogOpened() : setSettingsDialogClosed()}>
                <DialogTrigger asChild={true}>
                    <Button variant="ghost" size="icon" aria-label="Open settings">
                        <Settings size={16} />
                    </Button>
                </DialogTrigger>
                <DialogContent
                    aria-description="Interface for changing settings and preferences for the application"
                    aria-describedby="settings-dialog-description"
                >
                    <DialogHeader>
                        <DialogTitle>Settings</DialogTitle>
                    </DialogHeader>

                    <div className="mb-5">
                        <Command>
                            <CommandInput placeholder="Search settings…" />
                            <CommandList className="max-h-[min(30rem,calc(100svh-14rem))] py-1">
                                <CommandEmpty />

                                {/* ── Appearance ── */}
                                <CommandGroup heading="Appearance">
                                    <SettingsControlRow
                                        icon={
                                            <InteractiveIcon
                                                startIcon={Sun}
                                                endIcon={MoonStar}
                                                displayedState={getEffectiveDisplayModeBool(selectedDisplayMode)}
                                            />
                                        }
                                        label="Display Mode"
                                        description="Choose how the application handles light and dark modes."
                                    >
                                        <RadioGroup
                                            value={selectedDisplayMode}
                                            onValueChange={(value) => {
                                                if (value === "light" || value === "dark") {
                                                    try {
                                                        setDisplayMode(value);
                                                    } catch (error) {
                                                        console.log("[SettingsDialog] Error setting display mode store:", error);
                                                    }
                                                }
                                            }}
                                            className="flex gap-4"
                                        >
                                            <div className="flex items-center gap-1.5">
                                                <RadioGroupItem value="light" id="displaymode_light" />
                                                <Label htmlFor="displaymode_light" className="cursor-pointer font-normal text-sm">Light</Label>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <RadioGroupItem value="dark" id="displaymode_dark" />
                                                <Label htmlFor="displaymode_dark" className="cursor-pointer font-normal text-sm">Dark</Label>
                                            </div>
                                        </RadioGroup>
                                    </SettingsControlRow>

                                    <SettingsControlRow
                                        icon={
                                            <InteractiveIcon
                                                easing="smooth"
                                                startIcon={setSelectedLanguageStartIcon}
                                                endIcon={setSelectedLanguageEndIcon}
                                                displayedState={languageSelectOpen}
                                            />
                                        }
                                        label="Language"
                                        description="Select your preferred language for the application interface."
                                    >
                                        <Select
                                            value={selectedLanguage}
                                            onOpenChange={setLanguageSelectOpen}
                                            open={languageSelectOpen}
                                            onValueChange={setSelectedLanguage as (value: string) => void}
                                        >
                                            <SelectTrigger className="h-8 text-sm">
                                                <SelectValue>
                                                    {LANGUAGES.find((l) => l.value === selectedLanguage)?.label || "Select Language"}
                                                </SelectValue>
                                            </SelectTrigger>
                                            <SelectContent position="popper">
                                                <SelectGroup>
                                                    <SelectLabel>Languages</SelectLabel>
                                                    {LANGUAGES.map((option) => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </SettingsControlRow>
                                </CommandGroup>

                                {/* ── Privacy ── */}
                                <CommandGroup heading="Privacy">
                                    <SettingsToggleRow
                                        icon={
                                            <InteractiveIcon
                                                easing="smooth"
                                                startIcon={allowOptionalCookiesStartIcon}
                                                endIcon={allowOptionalCookiesEndIcon}
                                                displayedState={allowOptionalCookies}
                                            />
                                        }
                                        label="Optional Cookies"
                                        description="Opt in to optional cookies. Every collection follows strict guidelines and is done only if necessary for functionality or research. Your data is anonymized."
                                        active={allowOptionalCookies}
                                        onSelect={() => setAllowOptionalCookies(!allowOptionalCookies)}
                                        privacyHref="/privacy"
                                    />

                                    <SettingsToggleRow
                                        icon={
                                            <InteractiveIcon
                                                easing="smooth"
                                                startIcon={allowAnalyticsStartIcon}
                                                endIcon={allowAnalyticsEndIcon}
                                                displayedState={allowAnalytics}
                                            />
                                        }
                                        label="Analytics"
                                        description="Allow analytics to help us research and improve your experience. Your data is anonymized."
                                        active={allowAnalytics}
                                        onSelect={() => setAllowAnalytics(!allowAnalytics)}
                                        privacyHref="/privacy#analytics"
                                    />

                                    <SettingsToggleRow
                                        icon={
                                            <InteractiveIcon
                                                easing="clean"
                                                startIcon={allowLocalStorageStartIcon}
                                                endIcon={allowLocalStorageEndIcon}
                                                displayedState={allowLocalStorage}
                                            />
                                        }
                                        label="Local Storage"
                                        description="Allow use of your browser's local storage to maintain state across sessions and enable customization."
                                        active={allowLocalStorage}
                                        onSelect={() => setAllowLocalStorage(!allowLocalStorage)}
                                        privacyHref="/privacy"
                                    />

                                    <SettingsToggleRow
                                        icon={
                                            <InteractiveIcon
                                                easing="clean"
                                                startIcon={allowServerSyncStartIcon}
                                                endIcon={allowServerSyncEndIcon}
                                                displayedState={allowServerSync}
                                            />
                                        }
                                        label="Server Sync"
                                        description={
                                            allowLocalStorage
                                                ? "Your data is stored on our servers in Frankfurt, Germany — ISAE, ISO and TÜV certified, powered by renewable energy, under German and European law."
                                                : "Sync your data across devices via our secure servers."
                                        }
                                        active={allowServerSync}
                                        disabled={!allowLocalStorage}
                                        disabledHint="Requires Local Storage"
                                        onSelect={() => setAllowServerSync(!allowServerSync)}
                                        privacyHref="/privacy"
                                    />
                                </CommandGroup>

                                {/* ── API Keys ── */}
                                <CommandGroup heading="API Keys">
                                    {apiKeysItems.length > 0 && (
                                        <CommandItem className="cursor-default">
                                            <div className="flex w-full flex-col gap-2 py-1">
                                                {apiKeysItems.map(([provider, apiKey]) => (
                                                    <APIKeyItem
                                                        key={provider}
                                                        provider={provider}
                                                        apiKey={apiKey}
                                                        validationState={validationStates[provider]}
                                                        onValidate={() => handleValidate(apiKey, provider)}
                                                    />
                                                ))}
                                            </div>
                                        </CommandItem>
                                    )}

                                    {apiKeysItems.length === 0 && (
                                        <CommandItem className="cursor-default">
                                            <Empty>
                                                <EmptyHeader>
                                                    <EmptyMedia />
                                                    <EmptyTitle>No API Keys provided…</EmptyTitle>
                                                    <EmptyDescription>
                                                        To learn more about why you would need an API Key and how to add one, please click{" "}
                                                        <a href="/blog/api-key" className="underline">here</a>.
                                                    </EmptyDescription>
                                                </EmptyHeader>
                                                <EmptyContent>
                                                    <Field>
                                                        <div className="flex flex-col gap-2 w-full">
                                                            <div className="flex gap-2">
                                                                <Input
                                                                    id="add-new-api-key"
                                                                    aria-label="API key"
                                                                    placeholder="Enter your key here…"
                                                                    className="flex-1"
                                                                    type={showAPIKey ? "text" : "password"}
                                                                    value={newAPIKey}
                                                                    onChange={(e) => setNewAPIKey(e.target.value)}
                                                                />
                                                                <Button
                                                                    variant="outline"
                                                                    size="icon"
                                                                    aria-label="Show Input"
                                                                    onClick={() => setShowAPIKey(!showAPIKey)}
                                                                >
                                                                    <InteractiveIcon
                                                                        easing="elastic"
                                                                        startIcon={hideAPIKeyEntryStartIcon}
                                                                        endIcon={hideAPIKeyEntryEndIcon}
                                                                        displayedState={showAPIKey}
                                                                    />
                                                                </Button>
                                                            </div>
                                                            <Button
                                                                className="w-full"
                                                                disabled={newAPIKey.length < 7 || detectProvider(newAPIKey) === null}
                                                                onClick={() => {
                                                                    if (!requireLocalStorageNotification()) return;
                                                                    const provider = detectProvider(newAPIKey);
                                                                    if (provider !== null) {
                                                                        const saved = setAPIKey(provider, newAPIKey);
                                                                        if (saved) {
                                                                            settingSavedNotification("Saved successfully.");
                                                                        } else {
                                                                            errorNotification("Failed to save API key — storage permission was denied.");
                                                                        }
                                                                        setNewAPIKey("");
                                                                    }
                                                                }}
                                                            >
                                                                Add
                                                            </Button>
                                                        </div>
                                                        <FieldDescription>
                                                            {newAPIKey.length > 6
                                                                ? detectProvider(newAPIKey) !== null
                                                                    ? <>Detected provider: <strong>{detectProvider(newAPIKey)}</strong></>
                                                                    : "Unknown provider — key not recognized"
                                                                : newAPIKey.length > 0
                                                                    ? "Unknown provider — keep typing"
                                                                    : "Currently we support API keys from Google Gemini, Anthropic and OpenAI."
                                                            }
                                                        </FieldDescription>
                                                    </Field>
                                                </EmptyContent>
                                            </Empty>
                                        </CommandItem>
                                    )}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}