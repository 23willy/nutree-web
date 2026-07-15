"use client";

import { useSettingsStore } from "@/core/settings/stores/SettingsStore";
import { useCallback } from "react";
import { useTheme } from "next-themes";

type DisplayMode = "light" | "dark";

export function useDisplayMode() {

    const { setTheme, resolvedTheme } = useTheme();

    // Receive DisplayMode from the store
    const selectedDisplayMode  = useSettingsStore(
        (state) => state.selectedDisplayMode as DisplayMode,
    );
    const setSelectedDisplayMode  = useSettingsStore(
        (state) => state.setSelectedDisplayMode
    );

    // Setting the theme in next-themes and the store
    const setDisplayMode = useCallback(
        (mode: DisplayMode) => {
            setSelectedDisplayMode(mode);
            setTheme(mode);
        }, [setSelectedDisplayMode, setTheme],
    );

    // Toggling between light and dark DisplayMode
    const toggleDisplayMode = useCallback(() => {
        const nextDisplayMode: DisplayMode = selectedDisplayMode === "dark" ? "light" : "dark";
        setDisplayMode(nextDisplayMode);

    }, [selectedDisplayMode, setDisplayMode]);

    return {
        toggleDisplayMode,
        setDisplayMode,
        resolvedTheme,
        selectedDisplayMode,
    };

}