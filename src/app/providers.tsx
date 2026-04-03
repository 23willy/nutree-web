"use client";

import React from "react";
import { useProfileSync } from "@/user/hooks/useProfileSync";

export function AppProviders({ children }: { children: React.ReactNode }) {
    useProfileSync();
    return <>{children}</>;
}