"use client";

import { useEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ShinyText from "@/components/effects/ShinyText";
import { FluidHoverHighlight } from "@/components/fluid-hover-highlight";
import { useFluidHover, useRegisterFluidHoverItem } from "@/hooks/use-fluid-hover";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { cn } from "@/lib/utils";
import site from "@/content/site.json";

if (typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
}

const STYLES = `
.footer-giant-bg-text {
  font-size: 26vw;
  line-height: 0.75;
  font-weight: 900;
  letter-spacing: -0.05em;
  color: transparent;
}
.footer-giant-bg-text::before,
.footer-giant-bg-text::after {
  content: attr(data-text);
  position: absolute;
  inset: 0;
}
/* outline: text-stroke traces every contour of the variable Geist (t = stem + crossbar), the svg filter only the outer edge. Opaque color + opacity, since the filter only fully cuts out an opaque inside */
.footer-giant-bg-text::before {
  color: var(--foreground);
  opacity: 0.05;
  filter: url(#footer-giant-outline);
}
/* fill on its own layer: background-clip:text would otherwise also clip to the outline layer's text */
.footer-giant-bg-text::after {
  color: transparent;
  background: linear-gradient(180deg, color-mix(in oklch, var(--foreground) 10%, transparent) 0%, transparent 60%);
  -webkit-background-clip: text;
  background-clip: text;
}
`;

const LEGAL_SLUGS = site.order.legal;

const appVersion = process.env.NEXT_PUBLIC_APP_VERSION ?? "";
const FEEDBACK_HREF = `mailto:${site.values.email}?subject=Feedback%3A&body=app-version%3A${appVersion}`;
const quickLinks: { label: string; href: string }[] = [
    { label: "Get the mobile app", href: "#" },
    { label: "Send us your feedback", href: FEEDBACK_HREF },
    { label: "nutree for your Business", href: "#" },
];

const SHINE_SPEED = 1.0;

function FooterLink({ label, href }: { label: string; href: string }) {
    const [playing, setPlaying] = useState(false);
    const textRef = useRef<HTMLSpanElement>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleMouseEnter = () => {
        gsap.to(textRef.current, { opacity: 1, duration: 0.15, ease: "power2.out" });
        if (playing) return;
        setPlaying(true);
        timerRef.current = setTimeout(() => setPlaying(false), SHINE_SPEED * 1000);
    };

    const handleMouseLeave = () => {
        gsap.to(textRef.current, { opacity: 0.35, duration: 0.15, ease: "power2.inOut" });
    };

    useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

    return (
        <Link
            href={href}
            className="flex items-center gap-2.5 w-fit group"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <span className="text-foreground/20 group-hover:text-foreground/40 transition-colors duration-200 text-xs select-none">–</span>
            <span ref={textRef} style={{ opacity: 0.35 }}>
                <ShinyText
                    text={label}
                    disabled={!playing}
                    speed={SHINE_SPEED}
                    color="color-mix(in oklch, var(--foreground) 90%, transparent)"
                    shineColor="color-mix(in oklch, var(--foreground) 40%, transparent)"
                    className="text-sm"
                />
            </span>
        </Link>
    );
}

export function Footer() {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const giantTextRef = useRef<HTMLDivElement>(null);
    const topSectionRef = useRef<HTMLDivElement>(null);
    const bottomBarRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (typeof window === "undefined" || !wrapperRef.current) return;

        const ctx = gsap.context(() => {
            gsap.fromTo(
                giantTextRef.current,
                { y: "10vh", scale: 0.8, opacity: 0 },
                {
                    y: "0vh", scale: 1, opacity: 1, ease: "power1.out",
                    scrollTrigger: {
                        trigger: wrapperRef.current,
                        start: "top 80%",
                        end: "bottom bottom",
                        scrub: 1,
                    },
                }
            );

            gsap.timeline({
                scrollTrigger: {
                    trigger: wrapperRef.current,
                    start: "top bottom",
                    once: true,
                },
            })
                .fromTo(topSectionRef.current, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, ease: "power2.out" })
                .fromTo(bottomBarRef.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, "-=0.4");
        }, wrapperRef);

        return () => ctx.revert();
    }, []);

    return (
        <>
            <style dangerouslySetInnerHTML={{ __html: STYLES }} />

            {/* Divider — z-20 keeps it above the fixed footer, which overhangs this wrapper */}
            <div className="relative z-20 w-full border-t border-border/60" />

            <div
                ref={wrapperRef}
                className="relative h-[48vh] w-full"
                style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
            >
                <footer className="fixed bottom-0 left-0 flex h-screen w-full flex-col justify-end overflow-hidden bg-background text-foreground">

                    {/* Top section — pinned to top of visible 48vh area */}
                    <div ref={topSectionRef} className="absolute z-10 left-0 w-full px-6 md:px-12 flex flex-col gap-5" style={{ bottom: "calc(48vh - 11rem)", opacity: 0 }}>
                        <div className="flex items-baseline">
                            <p className="text-base font-semibold text-foreground/80 tracking-tight">nutree</p>
                            <span className="text-base text-brand mr-4">.</span>
                            <p className="text-xs text-foreground/30">mindful nutrition made easy</p>
                        </div>
                        <div className="flex flex-col gap-2.5">
                            {quickLinks.map(({ label, href }) => (
                                <FooterLink key={label} label={label} href={href} />
                            ))}
                        </div>
                    </div>

                    {/* Giant background text */}
                    <div
                        ref={giantTextRef}
                        data-text="nutree"
                        className="footer-giant-bg-text absolute bottom-[-5vh] left-1/2 -translate-x-1/2 whitespace-nowrap z-10 pointer-events-none select-none"
                    >
                        nutree
                    </div>
                    {/* outline filter for the giant text: grows the filled glyphs 1px and keeps only the rim, so the overlapping contours of the variable font don't show inside the letters */}
                    <svg aria-hidden width="0" height="0" className="absolute">
                        <filter id="footer-giant-outline">
                            <feMorphology in="SourceGraphic" operator="dilate" radius="1" result="grown" />
                            <feComposite in="grown" in2="SourceGraphic" operator="out" />
                        </filter>
                    </svg>

                    <FooterBottomBar ref={bottomBarRef} style={{ opacity: 0 }} backToTop />
                </footer>
            </div>
        </>
    );
}

// copyright + legal links row under the motion footer; backToTop adds the scroll-up button.
function FooterBottomBar({ ref, style, backToTop = false }: { ref?: Ref<HTMLDivElement>; style?: CSSProperties; backToTop?: boolean }) {
    return (
        <div ref={ref} className="relative z-10 w-full pb-8 px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-4" style={style}>
            <p className="text-[10px] text-foreground/30 font-medium tracking-widest uppercase order-2 md:order-1">
                © 2026 nutree
            </p>

            <LegalLinks className="order-1 md:order-2" />

            {backToTop && (
                <button
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    className="order-3 text-xs text-foreground/30 hover:text-foreground/70 transition-colors duration-200"
                >
                    ↑ Back to top
                </button>
            )}
        </div>
    );
}

// the slim end-of-page footer for long scrolling pages (profile, the last legal page): a hairline, then wordmark + ©, the legal links and the app version in one row, no motion so it's there on first paint; phones get the links on top and wordmark | version below.
export function SimpleFooter({ className }: { className?: string }) {
    return (
        <footer className={cn("not-typeset grid grid-cols-2 items-center gap-y-3 border-t border-border/60 pt-6 md:grid-cols-[1fr_auto_1fr]", className)}>
            <p className="row-start-2 flex items-baseline text-xs text-foreground/40 md:col-start-1 md:row-start-1">
                <span className="font-semibold text-foreground/80">nutree</span>
                <span className="text-brand">.</span>
                <span className="ml-2">© 2026</span>
            </p>

            <LegalLinks className="col-span-2 row-start-1 w-fit md:col-span-1 md:col-start-2" />

            {appVersion && (
                <span className="row-start-2 justify-self-end text-xs text-foreground/40 md:col-start-3 md:row-start-1">
                    v{appVersion}
                </span>
            )}
        </footer>
    );
}

// the legal pages in site.json's order under one ff fluid-hover highlight that glides sideways between them, labels from common.footer.legal; -mx-2 cancels the link padding so the text stays aligned with the bar's edges.
export function LegalLinks({ className }: { className?: string }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const hover = useFluidHover(containerRef, { axis: "x" });
    const { translations } = useTranslation("common");
    const labels: Record<string, string | undefined> = translations.footer?.legal ?? {};

    return (
        <div ref={containerRef} {...hover.handlers} className={cn("relative -mx-2 flex items-center gap-1", className)}>
            <FluidHoverHighlight hover={hover} className="rounded-md" />
            {LEGAL_SLUGS.map((slug, index) => (
                <LegalLink key={slug} index={index} registerItem={hover.registerItem} label={labels[slug] ?? ""} href={`/${slug}`} />
            ))}
            <LegalLink index={LEGAL_SLUGS.length} registerItem={hover.registerItem} label={translations.footer?.contact ?? ""} href="/contact"></LegalLink>
        </div>
    );
}

// one legal link: registers with the row's fluid hover; relative so it paints above the highlight.
function LegalLink({ index, registerItem, label, href }: { index: number; registerItem: (index: number, element: HTMLElement | null) => void; label: string; href: string }) {
    const ref = useRef<HTMLAnchorElement>(null);
    useRegisterFluidHoverItem(registerItem, index, ref);

    return (
        <Link
            ref={ref}
            href={href}
            className="relative rounded-md px-2 py-1 text-xs text-foreground/40 hover:text-foreground/80 transition-colors duration-200"
        >
            {label}
        </Link>
    );
}