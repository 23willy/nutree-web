"use client";

import { useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Pause, Play } from "lucide-react";

import Screensaver from "@/components/fancy/blocks/screensaver";
import { Header } from "@/components/nav/header";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { spring } from "@/lib/springs";

import food1 from "@/assets/not-found/pexels-amine-kubranur-cakiroglu.jpg";
import food2 from "@/assets/not-found/pexels-ekrulila.jpg";
import food3 from "@/assets/not-found/pexels-elizabethcoded.jpg";
import food4 from "@/assets/not-found/pexels-fauxels.jpg";
import food5 from "@/assets/not-found/pexels-this-and-no-internet.jpg";
import food6 from "@/assets/not-found/pexels-yunustug.jpg";

const BOUNCERS = [
    { src: food1, caption: "breakfast", x: 4, y: 8, angle: 10, speed: 1.3 },
    { src: food2, caption: "coffee", x: 88, y: 12, angle: 100, speed: 1.6 },
    { src: food3, caption: "canopy", x: 12, y: 88, angle: -80, speed: 1.5 },
    { src: food4, caption: "sharing", x: 92, y: 84, angle: 190, speed: 1.4 },
    { src: food5, caption: "dateNight", x: 50, y: 4, angle: 165, speed: 1.7 },
    { src: food6, caption: "meadow", x: 46, y: 96, angle: -15, speed: 1.35 },
];

// deliberately slower than the ff fade tier: a loaded photo replacing its blur reads as a pop at 0.08s.
const PHOTO_FADE = { duration: 0.4, ease: "easeOut" } as const;

const ICON_SHOWN = { opacity: 1, scale: 1, filter: "blur(0px)" };
const ICON_HIDDEN = { opacity: 0, scale: 0.6, filter: "blur(4px)" };
const ICON_ENTER = { type: "tween", duration: spring.fast.duration, ease: "easeOut" } as const;
const ICON_LEAVE = { type: "tween", ...spring.fast.exit, ease: "easeIn" } as const;

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "";

// root 404 for unmatched urls and notFound() outside /board: header + a full-height ff surface-1 floor where each photo starts at its own edge spot, angle and speed and bounces dvd-screensaver style behind a frosted surface-2 message card (bottom-anchored on phones to leave the photos room), photos can be grabbed and thrown and show a goofy caption while held, a corner bar pauses them; back always renders and goes home when there is no history.
export default function NotFound() {
    const { t } = useTranslation("common");
    const pathname = usePathname();
    const router = useRouter();
    const containerRef = useRef<HTMLDivElement>(null);
    const [paused, setPaused] = useState(false);

    const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"));

    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-surface-1">
            <title>{`nutree - ${t("notFound.pageTitle")}`}</title>

            <Header />

            <div ref={containerRef} className="relative flex min-h-0 flex-1 items-end justify-center overflow-hidden px-4 pb-16 md:items-center md:pb-0">
                {BOUNCERS.map(({ src, caption, x, y, angle, speed }, index) => (
                    <Screensaver
                        key={index}
                        containerRef={containerRef}
                        speed={speed}
                        startPosition={{ x, y }}
                        startAngle={angle}
                        drag
                        paused={paused}
                        label={t(`notFound.captions.${caption}`)}
                    >
                        <BouncerPhoto src={src} />
                    </Screensaver>
                ))}

                <div className="relative z-10 flex max-w-md flex-col items-center gap-5 rounded-2xl border border-border/60 bg-surface-2/70 p-6 text-center backdrop-blur-xl">
                    <div className="flex flex-col gap-2">
                        <h1 className="text-2xl font-semibold text-foreground">
                            <span className="sr-only">404 – </span>
                            {t("notFound.oops")}
                        </h1>
                        <p className="text-base text-foreground">{t("notFound.title")}</p>
                        <p className="text-sm text-muted-foreground">{t("notFound.description")}</p>
                    </div>

                    <code className="w-fit max-w-full break-all rounded-md border border-border/50 bg-muted/30 px-2 py-1 font-mono text-xs text-muted-foreground">
                        {pathname}
                    </code>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" onClick={goBack}>
                            <ArrowLeft />
                            {t("notFound.back")}
                        </Button>
                        <Button asChild>
                            <Link href="/">{t("notFound.home")}</Link>
                        </Button>
                    </div>
                </div>

                <div className="absolute right-4 bottom-4 z-10 flex items-center gap-3 text-xs text-muted-foreground md:right-6 md:bottom-6">
                    {APP_VERSION && <span>v{APP_VERSION}</span>}
                    <a
                        href={`mailto:hey@nutree.life?subject=${encodeURIComponent("Broken link")}&body=${encodeURIComponent(`path: ${pathname}\napp-version: ${APP_VERSION}`)}`}
                        className="rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        {t("notFound.report")}
                    </a>
                    <PauseToggle paused={paused} onToggle={() => setPaused((p) => !p)} label={t("notFound.pauseAnimation")} />
                </div>
            </div>
        </div>
    );
}

// one bouncing photo: the static import's tiny blur shows at once as the box background, the sharp image loads eagerly and fades in over it, so slow loads never pop.
function BouncerPhoto({ src }: { src: StaticImageData }) {
    const [loaded, setLoaded] = useState(false);

    return (
        <div
            aria-hidden="true"
            className="relative size-20 overflow-hidden rounded-xl bg-muted bg-cover bg-center md:size-40"
            style={src.blurDataURL ? { backgroundImage: `url(${src.blurDataURL})` } : undefined}
        >
            <motion.div className="absolute inset-0" initial={false} animate={{ opacity: loaded ? 1 : 0 }} transition={PHOTO_FADE}>
                <Image
                    src={src}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 160px, 80px"
                    loading="eager"
                    draggable={false}
                    onLoad={() => setLoaded(true)}
                    className="select-none object-cover"
                />
            </motion.div>
        </div>
    );
}

// compact ff-sized toggle that pauses the bouncing photos (wcag 2.2.2): pause/play crossfade in one cell per the ff icon-swap recipe, stable label + aria-pressed; hidden under os reduced motion where nothing moves.
function PauseToggle({ paused, onToggle, label }: { paused: boolean; onToggle: () => void; label: string }) {
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-label={label}
            aria-pressed={paused}
            className="inline-flex size-7 motion-reduce:hidden items-center justify-center rounded-md transition-colors hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
            <span className="grid size-3.5">
                <motion.span className="col-start-1 row-start-1 flex" initial={false} animate={paused ? ICON_HIDDEN : ICON_SHOWN} transition={paused ? ICON_LEAVE : ICON_ENTER}>
                    <Pause className="size-3.5" />
                </motion.span>
                <motion.span className="col-start-1 row-start-1 flex" initial={false} animate={paused ? ICON_SHOWN : ICON_HIDDEN} transition={paused ? ICON_ENTER : ICON_LEAVE}>
                    <Play className="size-3.5" />
                </motion.span>
            </span>
        </button>
    );
}
