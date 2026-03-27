"use client";

import { z } from "zod";
import { MutableRefObject, useState } from "react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { useAPIKey } from "@/core/llm/hooks/useAPIKey";
import { detectProvider } from "@/core/llm/utils/detectProvider";
import type { LLMProvider } from "@/core/llm/types/providers";
import {InteractiveIcon} from "@/components/InteractiveIcon";
import {Eye, EyeOff} from "lucide-react";
import {useTranslation} from "@/settings/hooks/useTranslation";

const stepSchema = z.object({});

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>;
}

export default function Step5LLM({ validateRef }: Props) {
    const { setAPIKey, apiKeys } = useAPIKey();

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step5LLM;

    const [newAPIKey, setNewAPIKey] = useState("");
    const [showAPIKey, setShowAPIKey] = useState(false);

    validateRef.current = async () => true; // API key is optional — always allow proceeding

    const detectedProvider = newAPIKey.length > 6 ? detectProvider(newAPIKey) : null;
    const canAdd = newAPIKey.length >= 7 && detectedProvider !== null;

    const handleAdd = () => {
        const provider = detectedProvider as LLMProvider;
        if (!provider) return;
        setAPIKey(provider, newAPIKey);
        setNewAPIKey("");
    };

    const savedProviders = Object.keys(apiKeys) as LLMProvider[];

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

            {savedProviders.length > 0 && (
                <div className="flex flex-col gap-2">
                    <p className="text-sm font-medium">{t?.savedKeys}</p>
                    <div className="flex flex-wrap gap-2">
                        {savedProviders.map((provider) => (
                            <div
                                key={provider}
                                className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm"
                            >
                                <span>{provider}</span>
                                <span className="text-muted-foreground">✓</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}