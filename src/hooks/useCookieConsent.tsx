"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useSettingsStore } from "@/features/settings/stores/SettingsStore";
import { STORAGE_KEYS } from "@/lib/storageKeys";
const TOAST_ID = "cookie-consent";

export function useCookieConsent() {
    useEffect(() => {
        if (localStorage.getItem(STORAGE_KEYS.consent)) return;

        const timer = setTimeout(() => {
            toast("We use cookies", {
                id: TOAST_ID,
                description:
                    "We store preferences and usage data locally to improve your experience. You can change this anytime in Settings.",
                duration: 60_000,
                action: {
                    label: "Accept all",
                    onClick: () => {
                        localStorage.setItem(STORAGE_KEYS.consent, "accepted");
                        const store = useSettingsStore.getState();
                        store.setAllowLocalStorage(true);
                        store.setAllowOptionalCookies(true);
                        store.setAllowAnalytics(true);
                        store.setAllowServerSync(true);
                    },
                },
                cancel: {
                    label: "Essential only",
                    onClick: () => {
                        localStorage.setItem(STORAGE_KEYS.consent, "essential");
                        useSettingsStore.getState().setAllowLocalStorage(true);
                    },
                },
            });
        }, 0);

        return () => clearTimeout(timer);
    }, []);
}
