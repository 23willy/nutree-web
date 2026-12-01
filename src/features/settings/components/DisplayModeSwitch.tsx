"use client";

import gsap from "gsap"

import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import {useRef, useState} from "react";

import { useGSAP } from "@gsap/react";

import { useDisplayMode } from "@/features/settings/hooks/useDisplayMode";
import { Button } from "@/components/ui/button";


// TODO: de-clutter this shit and lay proper structure with LanguageSelector in SidebarSettings


if (typeof window !== 'undefined') {
    gsap.registerPlugin(MorphSVGPlugin);
}

const sunPathD = "M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41M12 7a5 5 0 100 10 5 5 0 000-10z";
const moonPathD = "M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z";

export default function DisplayModeSwitch() {

    const ssrDefaultPath = sunPathD;

    const pathRef = useRef<SVGPathElement>(null);
    const [isInitialPathSet, setIsInitialPathSet] = useState(false);

    const { resolvedTheme, toggleDisplayMode } = useDisplayMode();

    // const targetPath = currentTheme === "dark" ? moonPathD : sunPathD;


    const isMounted = typeof window !== "undefined";

    useGSAP(() => {
        if (!isMounted || !pathRef.current || !resolvedTheme) {
            return;
        }

        const targetPath = resolvedTheme === "dark" ? moonPathD : sunPathD;


        // on initial load set without delay
        if (!isInitialPathSet) {
            gsap.set(pathRef.current, { attr: { d: targetPath } });
            setIsInitialPathSet(true);

        } else {
            if (pathRef.current.getAttribute('d') !== targetPath) {
                gsap.to(pathRef.current, {
                    morphSVG: targetPath,
                    duration: 0.35,
                    ease: "power3.inOut",
                });
            }
        }
    }, { dependencies: [resolvedTheme, isMounted, isInitialPathSet, pathRef] });

    // disable prior to proper initialisation
    const buttonDisabled = !isMounted || !resolvedTheme || !isInitialPathSet;


    return (
        <Button
            variant="outline"
            size="icon"
            onClick={toggleDisplayMode}
            disabled={buttonDisabled}
            aria-label={
                buttonDisabled
                    ? "Toggle theme (loading)"
                    : `Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`
            }
        >
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
            >
                <path ref={pathRef} d={ssrDefaultPath} />
            </svg>
        </Button>
    )
}