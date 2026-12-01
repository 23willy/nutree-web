"use client";

import { useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { FloatingScene } from "@/components/FloatingScene";
import { Header } from "@/components/nav/Header";
import { LegalLinks } from "@/components/nav/Footer";
import { Button } from "@/components/ui/button";
import {useRoutePathname, useTranslation} from "@/features/settings/hooks/useTranslation";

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

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "";

// root 404 for unmatched urls and notFound() outside /board: header + the floating scene with food photos that show a goofy caption while held, the footer's legal links in the bottom-left corner and version + report link in the bottom-right, both the same distance from their edges (on phones the links sit one line higher and the card is lifted to clear both); back always renders and goes home when there is no history.
export default function NotFound() {
    const { t } = useTranslation("common");
    const pathname = useRoutePathname();
    const router = useRouter();

    const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"));

    const items = BOUNCERS.map(({ src, caption, ...spot }) => ({
        key: caption,
        node: <BouncerPhoto src={src} />,
        label: t(`notFound.captions.${caption}`),
        ...spot,
    }));

    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-surface-1">
            <title>{`nutree - ${t("notFound.pageTitle")}`}</title>

            <Header />

            <div className="relative flex min-h-0 flex-1 flex-col">
                <FloatingScene
                    className="min-h-0 flex-1 pb-24 md:pb-0"
                    items={items}
                    pauseLabel={t("notFound.pauseAnimation")}
                    corner={
                        <>
                            {APP_VERSION && <span>v{APP_VERSION}</span>}
                            <a
                                href={`mailto:hey@nutree.life?subject=${encodeURIComponent("Broken link")}&body=${encodeURIComponent(`path: ${pathname}\napp-version: ${APP_VERSION}`)}`}
                                className="rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                                {t("notFound.report")}
                            </a>
                        </>
                    }
                >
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
                </FloatingScene>

                <LegalLinks className="absolute bottom-12 left-4 z-10 h-7 md:bottom-6 md:left-6" />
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
