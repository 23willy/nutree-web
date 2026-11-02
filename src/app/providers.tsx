"use client";

import React, { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { useProfileSync } from "@/user/hooks/useProfileSync";
import { useCookieConsent } from "@/hooks/useCookieConsent";
import { useLocale } from "@/core/settings/hooks/useTranslation";
import { LOCALE_META } from "@/locales/registry";

// document language synced with locale language selection
function useDocumentLanguage() {
    const locale = useLocale();

    useEffect(() => {
        document.documentElement.lang = LOCALE_META[locale].tag;
    }, [locale]);
}

export function AppProviders({ children }: { children: React.ReactNode }) {
    useProfileSync();
    useCookieConsent();
    useDocumentLanguage();
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
