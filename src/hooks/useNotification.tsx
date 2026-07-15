"use client";

import { toast } from "@/components/ui/sonner";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { useSettingsStore } from "@/core/settings/stores/SettingsStore";
import { ValidationResult } from "@/core/llm/utils/validateApiKey";


export function useNotification() {

    const { t } = useTranslation("feedback");
    const { t: tSettings } = useTranslation("settings");
    const { allowLocalStorage } = useSettingsStore();

    const errorNotification = (title: string, description?: string) => toast.error(
        title, {
            description,
            duration: 5000,
        }
    );

    const requireLocalStorageNotification = (): boolean => {
        if(!allowLocalStorage) {
            toast.error(t("permission_localStorage_title"), {
                description: t("permission_localStorage_description"),
                duration: 5000,
                action: {
                    label: "Open Settings",
                    onClick: () => useSettingsStore.getState().setSettingsDialogOpened(),
                },
            });
            return false;
        }
        return true;
    }

    const settingSavedNotification = (description?: string) => {
        return toast.success(
            tSettings("status.settingSaved.title"), {
                description: description ?? tSettings("status.settingSaved.description"),
                duration: 3000,
            }
        );
    }

    const apiKeyValidationNotification = (result: ValidationResult)=> {
        const message = (result.message || result.error || "").toLowerCase();
        const isQuotaIssue = message.includes("quota") || message.includes("429");


        if(result.valid) {
            if(isQuotaIssue) {
                toast.warning("Key is valid.", {
                    description: "API Key is valid, but might be limited due to quota issues",
                    duration: 3000,
                });
            } else {
                toast.success("Key is valid.", {
                    description: "Key has been successfully connected to the provider.",
                    duration: 3000,
                });
            }
        } else {
            if(isQuotaIssue) {
                toast.error("Quota Exceeded", {
                    description: "The API key was rejected due to rate limits or quota exhaustion.",
                    duration: 5000
                });
            } else {
                errorNotification("Validation Failed", result.error || "Unknown error occurred");
            }
        }
    }

    return {
        errorNotification,
        settingSavedNotification,
        requireLocalStorageNotification,
        apiKeyValidationNotification
    }
}