"use client";

import {MutableRefObject, useEffect, useState} from "react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { detectProvider } from "@/core/llm/utils/detectProvider";
import type { LLMProvider } from "@/core/llm/types/providers";
import {InteractiveIcon} from "@/components/InteractiveIcon";
import {Eye, EyeOff} from "lucide-react";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>;
}

export default function Step5LLM({ validateRef }: Props) {
    const { apiKey, llmProvider } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step5LLM;

    const [newAPIKey, setNewAPIKey] = useState("");
    const [showAPIKey, setShowAPIKey] = useState(false);

    useEffect(() => {
        validateRef.current = async () => true; // API key is optional — always allow proceeding
    }, [validateRef]);

    const detectedProvider = newAPIKey.length > 6 ? detectProvider(newAPIKey) : null;
    const canAdd = newAPIKey.length >= 7 && detectedProvider !== null;

    const handleAdd = () => {
        const provider = detectedProvider as LLMProvider;
        if (!provider) return;
        set({ apiKey: newAPIKey, llmProvider: provider });
        setNewAPIKey("");
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">{t?.title}</h2>
                <p className="text-sm text-muted-foreground">{t?.description}</p>
            </div>

            <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                    <Input
                        placeholder={t?.input.placeholder}
                        aria-label={t?.input.label}
                        className="flex-1"
                        type={showAPIKey ? "text" : "password"}
                        value={newAPIKey}
                        onChange={(e) => setNewAPIKey(e.target.value)}
                    />
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Show Input"
                        onClick={() => setShowAPIKey(!showAPIKey)}>
                        <InteractiveIcon
                            easing="elastic"
                            startIcon={EyeOff}
                            endIcon={Eye}
                            displayedState={showAPIKey}
                        />
                    </Button>
                </div>

                <p className="text-xs text-muted-foreground min-h-4">
                    {newAPIKey.length > 6
                        ? detectedProvider !== null
                            ? <>{t?.detectedProvider} <strong>{detectedProvider}</strong></>
                            : t?.unknownProvider
                        : newAPIKey.length > 0
                            ? t?.keepTyping
                            : ""}
                </p>

                <Button className="w-full" disabled={!canAdd} onClick={handleAdd}>
                    {t?.addButton}
                </Button>
            </div>

            {llmProvider && apiKey && (
                <div className="flex flex-col gap-2">
                    <p className="text-sm font-medium">{t?.savedKeys}</p>
                    <div className="flex flex-wrap gap-2">
                        <div className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
                            <span>{llmProvider}</span>
                            <span className="text-muted-foreground">✓</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}