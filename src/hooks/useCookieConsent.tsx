"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useSettingsStore } from "@/core/settings/stores/SettingsStore";

const CONSENT_KEY = "consent_decision";
const TOAST_ID = "cookie-consent";

export function useCookieConsent() {
    useEffect(() => {
        if (localStorage.getItem(CONSENT_KEY)) return;

        const timer = setTimeout(() => {
            toast("We use cookies", {
                id: TOAST_ID,
                description:
                    "We store preferences and usage data locally to improve your experience. You can change this anytime in Settings.",
                duration: 60_000,
                action: {
                    label: "Accept all",
                    onClick: () => {
                        localStorage.setItem(CONSENT_KEY, "accepted");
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
                        localStorage.setItem(CONSENT_KEY, "essential");
                        useSettingsStore.getState().setAllowLocalStorage(true);
                    },
                },
            });
        }, 0);

        return () => clearTimeout(timer);
    }, []);
}
