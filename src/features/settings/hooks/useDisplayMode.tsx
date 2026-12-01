"use client";

import { useCallback } from "react";
import { useTheme } from "next-themes";

// light/dark mode read and set through next-themes, the only place the theme is stored.
export function useDisplayMode() {
    const { setTheme, resolvedTheme } = useTheme();

    const toggleDisplayMode = useCallback(() => {
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
    }, [resolvedTheme, setTheme]);

    return {
        toggleDisplayMode,
        setDisplayMode: setTheme,
        resolvedTheme,
    };
}
