"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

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
  -webkit-text-stroke: 1px color-mix(in oklch, var(--foreground) 5%, transparent);
  background: linear-gradient(180deg, color-mix(in oklch, var(--foreground) 10%, transparent) 0%, transparent 60%);
  -webkit-background-clip: text;
  background-clip: text;
}
`;

const links = ["About", "Our Mission", "Privacy Policy", "Terms of Service"];

export function MotionFooter() {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const giantTextRef = useRef<HTMLDivElement>(null);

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
        }, wrapperRef);

        return () => ctx.revert();
    }, []);

    return (
        <>
            <style dangerouslySetInnerHTML={{ __html: STYLES }} />

            <div className="w-full border-t border-border/60" />

            <div
                ref={wrapperRef}
                className="relative h-[60vh] w-full"
                style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
            >
                <footer className="fixed bottom-0 left-0 flex h-screen w-full flex-col justify-end overflow-hidden bg-background text-foreground">

                    {/* Giant background text */}
                    <div
                        ref={giantTextRef}
                        className="footer-giant-bg-text absolute -bottom-[5vh] left-1/2 -translate-x-1/2 whitespace-nowrap z-10 pointer-events-none select-none"
                    >
                        nutree
                    </div>

                    {/* Bottom bar */}
                    <div className="relative z-10 w-full pb-8 px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-4">
                        <p className="text-[10px] text-foreground/30 font-medium tracking-widest uppercase order-2 md:order-1">
                            © 2026 nutree
                        </p>

                        <div className="flex items-center gap-5 order-1 md:order-2">
                            {links.map((link) => (
                                <a
                                    key={link}
                                    href="#"
                                    className="text-xs text-foreground/40 hover:text-foreground/80 transition-colors duration-200"
                                >
                                    {link}
                                </a>
                            ))}
                        </div>

                        <button
                            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                            className="order-3 text-xs text-foreground/30 hover:text-foreground/70 transition-colors duration-200"
                        >
                            ↑ Back to top
                        </button>
                    </div>
                </footer>
            </div>
        </>
    );
}
