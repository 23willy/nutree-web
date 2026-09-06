"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff, Loader2, Trash2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CommandGroup, CommandItem } from "@/components/ui/command";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InteractiveIcon } from "@/components/InteractiveIcon";

import { useAPIKey } from "@/core/llm/hooks/useAPIKey";
import { useAPIKeySyncWithPermissions } from "@/core/llm/stores/APIKeyStore";
import { LLMProvider, PROVIDER_CONFIG } from "@/core/llm/types/providers";
import { detectProvider } from "@/core/llm/utils/detectProvider";
import { validateApiKey } from "@/core/llm/utils/validateApiKey";

import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { settingsSearchTerm } from "@/core/settings/utils/settingsSearch";
import { useNotification } from "@/hooks/useNotification";

type ValidationState = "idle" | "loading" | "valid" | "invalid";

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
    validationState: ValidationState | undefined;
    onValidate: () => void;
    onRemove: () => void;
    validateLabel: string;
}) {
    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border/50 bg-muted/30 px-3 py-2.5">
            <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-foreground">{PROVIDER_CONFIG[provider].label}</span>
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
                    className="relative h-7 px-2.5 text-xs aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
                    // The label stays rendered while loading — swapping it for the spinner
                    // emptied the button's accessible name mid-action.
                    aria-disabled={validationState === "loading"}
                    aria-busy={validationState === "loading"}
                    onClick={() => {
                        if (validationState === "loading") return;
                        onValidate();
                    }}
                >
                    {/* Ghost sizer: locks the width to the widest state (label + gap +
                        spinner) so the button never resizes. visibility:hidden keeps the
                        layout box but drops it from paint and from the a11y tree. */}
                    <span className="invisible flex items-center gap-1.5" aria-hidden="true">
                        {validateLabel}
                        <Loader2 className="size-3" />
                    </span>
                    {/* Real content, centred inside that fixed box in both states. */}
                    <span className="absolute inset-0 flex items-center justify-center gap-1.5">
                        {validateLabel}
                        {validationState === "loading" && (
                            <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                        )}
                    </span>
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

// ─── Add API key field ────────────────────────────────────────────────────────

interface AddAPIKeyFieldTranslations {
    input?: { placeholder?: string; showAriaLabel?: string };
    addButton?: string;
    replaceButton?: string;
    provider?: { detected?: string; unknown?: string; keepTyping?: string; supportedProviders?: string };
}

function AddAPIKeyField({
    value,
    onChange,
    show,
    onToggleShow,
    onAdd,
    hasKeyForProvider,
    t,
}: {
    value: string;
    onChange: (value: string) => void;
    show: boolean;
    onToggleShow: () => void;
    onAdd: () => void;
    hasKeyForProvider: (provider: LLMProvider) => boolean;
    t?: AddAPIKeyFieldTranslations;
}) {
    const detectedProvider = value.length > 6 ? detectProvider(value) : null;
    const isReplace = detectedProvider !== null && hasKeyForProvider(detectedProvider);

    return (
        <Field>
            <div className="flex flex-col gap-2 w-full">
                <div className="flex gap-2">
                    <Input
                        id="add-new-api-key"
                        aria-label="API key"
                        placeholder={t?.input?.placeholder}
                        className="flex-1"
                        type={show ? "text" : "password"}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                    />
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label={t?.input?.showAriaLabel}
                        onClick={onToggleShow}
                    >
                        <InteractiveIcon
                            easing="elastic"
                            startIcon={EyeOff}
                            endIcon={Eye}
                            displayedState={show}
                        />
                    </Button>
                </div>
                <Button
                    className="w-full"
                    disabled={value.length < 7 || detectedProvider === null}
                    onClick={onAdd}
                >
                    {isReplace ? (t?.replaceButton ?? "Replace existing key") : t?.addButton}
                </Button>
            </div>
            <FieldDescription>
                {value.length > 6
                    ? detectedProvider !== null
                        ? <>{t?.provider?.detected} <strong>{PROVIDER_CONFIG[detectedProvider].label}</strong></>
                        : t?.provider?.unknown
                    : value.length > 0
                        ? t?.provider?.keepTyping
                        : t?.provider?.supportedProviders
                }
            </FieldDescription>
        </Field>
    );
}

// ─── Group ────────────────────────────────────────────────────────────────────

export function SettingsApiKeysGroup() {
    const [newAPIKey, setNewAPIKey] = useState("");
    const [showAPIKey, setShowAPIKey] = useState(false);
    const [validationStates, setValidationStates] = useState<Record<string, ValidationState>>({});

    const { setAPIKey, apiKeys, removeAPIKey } = useAPIKey();
    const apiKeysItems = Object.entries(apiKeys) as [LLMProvider, string][];

    const {
        requireLocalStorageNotification,
        settingSavedNotification,
        errorNotification,
        apiKeyValidationNotification,
    } = useNotification();

    const clearValidationState = (provider: LLMProvider) => {
        setValidationStates(prev => { const s = { ...prev }; delete s[provider]; return s; });
    };

    const handleValidate = async (apiKey: string, provider: LLMProvider) => {
        setValidationStates(prev => ({ ...prev, [provider]: "loading" }));
        const result = await validateApiKey(apiKey);
        apiKeyValidationNotification(result);
        setValidationStates(prev => ({ ...prev, [provider]: result.valid ? "valid" : "invalid" }));
    };

    const handleAddKey = () => {
        if (!requireLocalStorageNotification()) return;
        const provider = detectProvider(newAPIKey);
        if (provider === null) return;

        const isReplace = !!apiKeys[provider];
        clearValidationState(provider);
        const saved = setAPIKey(provider, newAPIKey);
        if (saved) {
            settingSavedNotification(isReplace ? "Replaced the existing key." : "Saved successfully.");
            // Validate the freshly saved key right away — badge appears on the list item
            void handleValidate(newAPIKey, provider);
        } else {
            errorNotification("Failed to save API key — storage permission was denied.");
        }
        setNewAPIKey("");
    };

    useAPIKeySyncWithPermissions();

    const { translations } = useTranslation("settings");
    const t = translations.apiKeys;

    const addField = (
        <AddAPIKeyField
            value={newAPIKey}
            onChange={setNewAPIKey}
            show={showAPIKey}
            onToggleShow={() => setShowAPIKey(!showAPIKey)}
            onAdd={handleAddKey}
            hasKeyForProvider={(provider) => !!apiKeys[provider]}
            t={t}
        />
    );

    const searchTerms = settingsSearchTerm("apiKeys", "gemini", "openrouter");

    return (
        <CommandGroup heading={t?.title}>
            {apiKeysItems.length > 0 && (
                <CommandItem value={`${t?.title}`} keywords={searchTerms} className="cursor-default">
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
                                    clearValidationState(provider);
                                }}
                                validateLabel={t?.validation?.validate ?? "Check"}
                            />
                        ))}
                    </div>
                </CommandItem>
            )}

            {apiKeysItems.length === 0 ? (
                <CommandItem
                    value={`${t?.title} ${t?.empty?.title}`}
                    keywords={searchTerms}
                    className="cursor-default">
                    <Empty>
                        <EmptyHeader>
                            <EmptyMedia />
                            <EmptyTitle>{t?.empty?.title}</EmptyTitle>
                            <EmptyDescription>
                                {(() => {
                                    const [before, after] = (t?.empty?.description ?? "").split("%link%");
                                    return <>{before}<Link href="/faq?category=ai&open=how-to-get-an-api-key" className="underline">{t?.empty?.linkLabel}</Link>{after}</>;
                                })()}
                            </EmptyDescription>
                        </EmptyHeader>
                        <EmptyContent>
                            {addField}
                        </EmptyContent>
                    </Empty>
                </CommandItem>
            ) : (
                <CommandItem value={`${t?.title} ${t?.addAnother}`} keywords={searchTerms} className="cursor-default">
                    <div className="flex w-full flex-col gap-2 py-1">
                        <span className="text-xs text-muted-foreground">{t?.addAnother}</span>
                        {addField}
                    </div>
                </CommandItem>
            )}
        </CommandGroup>
    );
}