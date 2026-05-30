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
    MoonStar,
    ExternalLink,
    Sun,
    Eye,
    EyeOff,
    Settings,
    Lock,
    CheckCircle2,
    XCircle,
    Loader2,
    Trash2,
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
import {useTranslation} from "@/settings/hooks/useTranslation";
import Link from "next/link";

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
    return (
        <div
            className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 [&_svg]:text-inherit!",
                active
                    ? "border-primary/20 bg-primary/10 text-primary"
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
    learnMoreLabel?: string;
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
    learnMoreLabel = "Learn more",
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
                            ? <ShinyText text={label} speed={4} pauseOnHover color={isDark ? "#b5b5b5" : "#374151"} shineColor={isDark ? "#ffffff" : "#94a3b8"} className="text-sm font-medium leading-snug" />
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
                                {learnMoreLabel}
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
    onRemove,
    validateLabel,
}: {
    provider: LLMProvider;
    apiKey: string;
    validationState: "idle" | "loading" | "valid" | "invalid" | undefined;
    onValidate: () => void;
    onRemove: () => void;
    validateLabel: string;
}) {
    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border/50 bg-muted/30 px-3 py-2.5">
            <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-foreground">{provider}</span>
                    {validationState === "valid" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-1.5 py-0.5 text-[10px] font-medium text-green-600 dark:text-green-400">
                            <CheckCircle2 className="size-2.5 text-green-600 dark:text-green-400" strokeWidth={2.5} />
                            Valid
                        </span>
                    )}
                    {validationState === "invalid" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-1.5 py-0.5 text-[10px] font-medium text-red-600 dark:text-red-400">
                            <XCircle className="size-2.5 text-red-600 dark:text-red-400" strokeWidth={2.5} />
                            Invalid
                        </span>
                    )}
                </div>
                <span className="font-mono text-[11px] text-muted-foreground/70 tracking-wide">
                    {apiKey.slice(0, 8)}••••••••
                </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
                <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs"
                    disabled={validationState === "loading"}
                    onClick={onValidate}
                >
                    {validationState === "loading"
                        ? <Loader2 className="size-3 animate-spin" />
                        : validateLabel
                    }
                </Button>
                <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-muted-foreground/50 hover:text-destructive"
                    onClick={onRemove}
                >
                    <Trash2 className="size-3.5" />
                </Button>
            </div>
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

    const allowServerSyncStartIcon = getIconElementType("server-off");
    const allowServerSyncEndIcon = getIconElementType("server");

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

    const { setAPIKey, apiKeys, removeAPIKey } = useAPIKey();
    const apiKeysItems = Object.entries(apiKeys) as [LLMProvider, string][];

    const [validationStates, setValidationStates] = useState<Record<string, "idle" | "loading" | "valid" | "invalid">>({});

    const handleValidate = async (apiKey: string, provider: LLMProvider) => {
        setValidationStates(prev => ({ ...prev, [provider]: "loading" }));
        const result = await validateApiKey(apiKey);
        apiKeyValidationNotification(result);
        setValidationStates(prev => ({ ...prev, [provider]: result.valid ? "valid" : "invalid" }));
    };

    const { requireLocalStorageNotification, settingSavedNotification, errorNotification, apiKeyValidationNotification } = useNotification();

    useAPIKeySyncWithPermissions();

    const { translations } = useTranslation("settings");
    const tAppearance = translations.appearance;
    const tPrivacy = translations.privacy;
    const tApiKeys = translations.apiKeys;

    // TODO: allow user to access all data stored locally. -> visual interface to view and delete stored data (local storage, cookies, indexedDB, etc.) and provided API keys.

    return (
        <div className="fixed bottom-4 left-4 z-40">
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
                        <DialogTitle>{translations.title}</DialogTitle>
                    </DialogHeader>

                    <div className="mb-5">
                        <Command>
                            <CommandInput placeholder={translations.search} />
                            <CommandList className="max-h-[min(30rem,calc(100svh-14rem))] py-1">
                                <CommandEmpty />

                                {/* ── Appearance ── */}
                                <CommandGroup heading={tAppearance?.title}>
                                    <SettingsControlRow
                                        icon={
                                            <InteractiveIcon
                                                startIcon={Sun}
                                                endIcon={MoonStar}
                                                displayedState={getEffectiveDisplayModeBool(selectedDisplayMode)}
                                            />
                                        }
                                        label={tAppearance?.displayMode?.title ?? ""}
                                        description={tAppearance?.displayMode?.description ?? ""}
                                    >
                                        <RadioGroup
                                            value={selectedDisplayMode}
                                            onValueChange={(value) => {
                                                if (value === "light" || value === "dark") {
                                                    try {
                                                        setDisplayMode(value);
                                                    } catch (error) {
                                                        console.error("[SettingsDialog] Error setting display mode store:", error);
                                                    }
                                                }
                                            }}
                                            className="flex gap-4"
                                        >
                                            <div className="flex items-center gap-1.5">
                                                <RadioGroupItem value="light" id="displaymode_light" />
                                                <Label htmlFor="displaymode_light" className="cursor-pointer font-normal text-sm">{tAppearance?.displayMode?.light}</Label>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <RadioGroupItem value="dark" id="displaymode_dark" />
                                                <Label htmlFor="displaymode_dark" className="cursor-pointer font-normal text-sm">{tAppearance?.displayMode?.dark}</Label>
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
                                        label={tAppearance?.language?.title ?? ""}
                                        description={tAppearance?.language?.description ?? ""}
                                    >
                                        <Select
                                            value={selectedLanguage}
                                            onOpenChange={setLanguageSelectOpen}
                                            open={languageSelectOpen}
                                            onValueChange={setSelectedLanguage as (value: string) => void}
                                        >
                                            <SelectTrigger className="h-8 text-sm">
                                                <SelectValue>
                                                    {LANGUAGES.find((l) => l.value === selectedLanguage)?.label || tAppearance?.language?.placeholder}
                                                </SelectValue>
                                            </SelectTrigger>
                                            <SelectContent position="popper">
                                                <SelectGroup>
                                                    <SelectLabel>{tAppearance?.language?.menuTitle}</SelectLabel>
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
                                <CommandGroup heading={tPrivacy?.title}>
                                    <SettingsToggleRow
                                        icon={
                                            <InteractiveIcon
                                                easing="smooth"
                                                startIcon={allowOptionalCookiesStartIcon}
                                                endIcon={allowOptionalCookiesEndIcon}
                                                displayedState={allowOptionalCookies}
                                            />
                                        }
                                        label={tPrivacy?.optionalCookies?.title ?? ""}
                                        description={tPrivacy?.optionalCookies?.description}
                                        learnMoreLabel={tPrivacy?.learnMore}
                                        active={allowOptionalCookies}
                                        onSelect={() => setAllowOptionalCookies(!allowOptionalCookies)}
                                        privacyHref="/faq?category=privacy&open=are-cookies-used"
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
                                        label={tPrivacy?.analytics?.title ?? ""}
                                        description={tPrivacy?.analytics?.description}
                                        learnMoreLabel={tPrivacy?.learnMore}
                                        active={allowAnalytics}
                                        onSelect={() => setAllowAnalytics(!allowAnalytics)}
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
                                        label={tPrivacy?.localStorage?.title ?? ""}
                                        description={tPrivacy?.localStorage?.description}
                                        learnMoreLabel={tPrivacy?.learnMore}
                                        active={allowLocalStorage}
                                        onSelect={() => setAllowLocalStorage(!allowLocalStorage)}
                                        privacyHref="/faq?category=privacy&open=what-data-is-stored"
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
                                        label={tPrivacy?.serverSync?.title ?? ""}
                                        description={
                                            allowLocalStorage
                                                ? tPrivacy?.serverSync?.description
                                                : tPrivacy?.serverSync?.descriptionStorageOff
                                        }
                                        learnMoreLabel={tPrivacy?.learnMore}
                                        active={allowServerSync}
                                        disabled={!allowLocalStorage}
                                        disabledHint={tPrivacy?.serverSync?.disabledHint}
                                        onSelect={() => setAllowServerSync(!allowServerSync)}
                                        privacyHref="/faq?category=privacy&open=where-is-data-stored"
                                    />
                                </CommandGroup>

                                {/* ── API Keys ── */}
                                <CommandGroup heading={tApiKeys?.title}>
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
                                                        onRemove={() => {
                                                            removeAPIKey(provider);
                                                            setValidationStates(prev => { const s = { ...prev }; delete s[provider]; return s; });
                                                        }}
                                                        validateLabel={tApiKeys?.validation?.validate ?? "Check"}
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
                                                    <EmptyTitle>{tApiKeys?.empty?.title}</EmptyTitle>
                                                    <EmptyDescription>
                                                        {(() => {
                                                            const [before, after] = (tApiKeys?.empty?.description ?? "").split("%link%");
                                                            return <>{before}<Link href="/faq?category=ai&open=how-to-add-api-key" className="underline">{tApiKeys?.empty?.linkLabel}</Link>{after}</>;
                                                        })()}
                                                    </EmptyDescription>
                                                </EmptyHeader>
                                                <EmptyContent>
                                                    <Field>
                                                        <div className="flex flex-col gap-2 w-full">
                                                            <div className="flex gap-2">
                                                                <Input
                                                                    id="add-new-api-key"
                                                                    aria-label="API key"
                                                                    placeholder={tApiKeys?.input?.placeholder}
                                                                    className="flex-1"
                                                                    type={showAPIKey ? "text" : "password"}
                                                                    value={newAPIKey}
                                                                    onChange={(e) => setNewAPIKey(e.target.value)}
                                                                />
                                                                <Button
                                                                    variant="outline"
                                                                    size="icon"
                                                                    aria-label={tApiKeys?.input?.showAriaLabel}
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
                                                                        setValidationStates(prev => { const s = { ...prev }; delete s[provider]; return s; });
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
                                                                {tApiKeys?.addButton}
                                                            </Button>
                                                        </div>
                                                        <FieldDescription>
                                                            {newAPIKey.length > 6
                                                                ? detectProvider(newAPIKey) !== null
                                                                    ? <>{tApiKeys?.provider?.detected} <strong>{detectProvider(newAPIKey)}</strong></>
                                                                    : tApiKeys?.provider?.unknown
                                                                : newAPIKey.length > 0
                                                                    ? tApiKeys?.provider?.keepTyping
                                                                    : tApiKeys?.provider?.supportedProviders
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