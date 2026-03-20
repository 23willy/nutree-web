import { ElementType, useEffect, useRef } from "react";
import gsap from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";

interface InteractiveIconProps {
    startIcon: ElementType
    endIcon: ElementType
    displayedState: boolean
    className?: string
    easing?: InteractiveIconEasing
}

export type InteractiveIconEasing = "smooth" | "clean" | "bouncy" | "snappy" | "elastic";

const INTERACTIVE_ICON_EASINGS: Record<InteractiveIconEasing, gsap.EaseString> = {
    smooth: "power1.inOut",
    clean: "power4.inOut",
    bouncy: "elastic.out(1, 0.5)",
    snappy: "back.out(1.7)",
    elastic: "elastic.inOut(0.5, 1)"
}



export function InteractiveIcon ({startIcon: StartIcon, endIcon: EndIcon, displayedState, className, easing = "smooth" }: InteractiveIconProps) {

    if (typeof window !== 'undefined') {
        gsap.registerPlugin(MorphSVGPlugin);
    }

    const startIconRef = useRef<HTMLDivElement>(null);
    const endIconRef = useRef<HTMLDivElement>(null);

    const initialStartIconOpacity = displayedState ? 0 : 1;
    const initialEndIconOpacity = displayedState ? 1 : 0;

    useEffect(() => {

        if(!startIconRef.current || !endIconRef.current) {
            return;
        }

        const selector = "path, circle, rect, ellipse, line, polyline, polygon";

        MorphSVGPlugin.convertToPath(selector);

        const startIconElements = startIconRef.current.querySelectorAll<SVGPathElement>(selector);
        const endIconElements = endIconRef.current.querySelectorAll<SVGPathElement>(selector);

        if(startIconElements.length === 0 || endIconElements.length === 0) {
            return;
        }

        startIconElements.forEach((startElement, index) => {
            const endElement = endIconElements[index];
            if (!endElement) {
                return;
            }

            gsap.to(startElement, {
                morphSVG: displayedState ? endElement : startElement,
                duration: 0.4,
                ease: INTERACTIVE_ICON_EASINGS[easing]
            })
        })

        gsap.to(startIconRef.current, {
            opacity: displayedState ? 0 : 1,
            duration: 0.4,
            ease: INTERACTIVE_ICON_EASINGS[easing]
        })

        gsap.to(endIconRef.current, {
            opacity: displayedState ? 1 : 0,
            duration: 0.4,
            ease: INTERACTIVE_ICON_EASINGS[easing]
        })

    }, [displayedState, easing])


    return (
        <div className={`relative ${className || ""}`}>
            <div ref={startIconRef}>
                <StartIcon />
            </div>
            <div ref={endIconRef} className="absolute inset-0 opacity-0 pointer-events-none">
                <EndIcon />
            </div>
        </div>
    )
}