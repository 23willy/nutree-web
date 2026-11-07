"use client";

import React from "react";
import { MotionConfig } from "motion/react";
import { useProfileSync } from "@/user/hooks/useProfileSync";
import { useCookieConsent } from "@/hooks/useCookieConsent";

export function AppProviders({ children }: { children: React.ReactNode }) {
    useProfileSync();
    useCookieConsent();
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
