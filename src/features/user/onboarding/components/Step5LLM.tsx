"use client";

import {MutableRefObject, useEffect, useRef, useState} from "react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

import { detectProvider } from "@/features/llm/utils/detectProvider";
import { validateApiKey } from "@/features/llm/utils/validateApiKey";
import { findProvider, PROVIDER_NAMES, PROVIDERS } from "@/features/llm/llmClient";
import {IconSwap} from "@/components/IconSwap";
import {Check, ExternalLink, Eye, EyeOff} from "lucide-react";
import {useLocale, useTranslation} from "@/features/settings/hooks/useTranslation";
import {LOCALE_META} from "@/locales/registry";
import {useOnboardingStore} from "@/features/user/stores/OnboardingStore";
import {ProviderPill} from "@/features/faq/components/FAQSection";
import {type LLMProvider} from "@/features/llm/types/providers";
import {typeClass} from "@/lib/type-scale";
import {fontWeights} from "@/lib/font-weight";

export type KeyStatus = "empty" | "unvalidated" | "checking" | "validated" | "invalid";

type Failure = "unknown" | "format" | "rejected";

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>;
    onStatusChange?: (status: KeyStatus) => void;
}

const EYE_ICONS = { hidden: EyeOff, shown: Eye };

// the status a typed key starts in: nothing, the key that is already saved, or a new key still to validate
function statusFor(key: string): KeyStatus {
    const trimmed = key.trim();
    if (!trimmed) return "empty";
    return trimmed === useOnboardingStore.getState().apiKey ? "validated" : "unvalidated";
}

export default function Step5LLM({ validateRef, onStatusChange }: Props) {
    const set = useOnboardingStore((state) => state.set);

    const { translations, t: tr } = useTranslation("onboarding");
    const t = translations.onboarding?.step5LLM;
    const locale = useLocale();
    const providerList = new Intl.ListFormat(LOCALE_META[locale].tag, { type: "conjunction" }).format(PROVIDERS.map((provider) => provider.label));

    const [newAPIKey, setNewAPIKey] = useState(() => useOnboardingStore.getState().apiKey ?? "");
    const [showAPIKey, setShowAPIKey] = useState(false);
    const [status, setStatus] = useState<KeyStatus>(() => statusFor(newAPIKey));
    const [failure, setFailure] = useState<Failure | null>(null);
    const latestKey = useRef(newAPIKey);

    // the "no key yet?" box: one guide per provider, picked with the pill
    const guides: Record<LLMProvider, { steps: string[]; link: string }> = t?.guide.providers ?? {};
    const guideProviderIds = Object.keys(guides);
    const [guideProvider, setGuideProvider] = useState<LLMProvider>("googleGemini");
    const guide = guides[guideProvider];

    const detectedProvider = newAPIKey.length > 6 ? detectProvider(newAPIKey) : null;
    const savedProvider = useOnboardingStore((state) => state.llmProvider);

    useEffect(() => { onStatusChange?.(status); }, [status, onStatusChange]);

    // a key is optional: an empty field skips (and drops a saved key); a new key is validated first, and only the next click continues
    useEffect(() => {
        validateRef.current = async () => {
            const key = newAPIKey.trim();
            if (!key) { set({ apiKey: null, llmProvider: null }); return true; }
            if (status === "validated") return true;
            if (status === "checking") return false;

            const fail = (reason: Failure) => { setFailure(reason); setStatus("invalid"); return false; };

            const provider = detectProvider(key);
            if (!provider) return fail("unknown");

            setStatus("checking");
            const result = await validateApiKey(key);
            if (latestKey.current.trim() !== key) return false;
            if (!result.formatValid) return fail("format");
            if (!result.valid) return fail("rejected");

            set({ apiKey: key, llmProvider: provider });
            setStatus("validated");
            return false;
        };
    }, [validateRef, newAPIKey, status, set]);

    const handleChange = (value: string) => {
        latestKey.current = value;
        setNewAPIKey(value);
        setFailure(null);
        setStatus(statusFor(value));
    };

    const failureMessage = failure === "unknown"
        ? tr("onboarding.step5LLM.errors.unknown", { providers: PROVIDER_NAMES })
        : failure === "format"
            // TODO: needs a cleaner replacement, the ?? "" only exists for the types since the id always comes from providers.json
            ? tr("onboarding.step5LLM.errors.format", { provider: detectedProvider ? findProvider(detectedProvider)?.label ?? "" : "" })
            : t?.errors.rejected;

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <h2 className={typeClass("title")} style={{ fontVariationSettings: fontWeights.semibold }}>{t?.title}</h2>
                <p className="text-sm text-muted-foreground">{tr("onboarding.step5LLM.description", { providers: providerList })}</p>
            </div>

            <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                    <Input
                        placeholder={t?.input.placeholder}
                        aria-label={t?.input.label}
                        aria-invalid={status === "invalid"}
                        className="flex-1"
                        type={showAPIKey ? "text" : "password"}
                        value={newAPIKey}
                        onChange={(e) => handleChange(e.target.value)}
                    />
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label={showAPIKey ? t?.input.hide : t?.input.show}
                        onClick={() => setShowAPIKey(!showAPIKey)}>
                        <IconSwap icons={EYE_ICONS} value={showAPIKey ? "shown" : "hidden"} />
                    </Button>
                </div>

                {status === "invalid" ? (
                    <FieldError errors={[{ message: failureMessage }]} />
                ) : (
                    <p aria-live="polite" className="flex min-h-4 items-center gap-1.5 text-xs text-muted-foreground">
                        {status === "checking"
                            ? t?.checking
                            : status === "validated"
                                ? <>
                                    <Check size={14} className="shrink-0 text-foreground" />
                                    <span>{t?.validated} · <strong>{savedProvider ? findProvider(savedProvider)?.label : ""}</strong></span>
                                </>
                                : newAPIKey.length > 6
                                    ? detectedProvider !== null
                                        ? <span>{t?.detectedProvider} <strong>{findProvider(detectedProvider)?.label}</strong></span>
                                        : t?.unknownProvider
                                    : newAPIKey.length > 0
                                        ? t?.keepTyping
                                        : ""}
                    </p>
                )}
            </div>

            <div className="flex flex-col gap-2 rounded-lg bg-muted/50 p-4">
                <p className="text-xs font-medium text-foreground">{t?.guide.title}</p>
                <ProviderPill className="self-start" providerIds={guideProviderIds} active={guideProvider} onChange={setGuideProvider} />
                <ol className="list-decimal space-y-1 pl-4 text-xs text-muted-foreground marker:text-muted-foreground">
                    {guide?.steps.map((line) => <li key={line}>{line}</li>)}
                </ol>
                <a
                    href={findProvider(guideProvider)?.keyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center gap-1 text-xs text-foreground underline underline-offset-2"
                >
                    {guide?.link}
                    <ExternalLink size={12} aria-hidden="true" />
                </a>
            </div>
        </div>
    );
}
