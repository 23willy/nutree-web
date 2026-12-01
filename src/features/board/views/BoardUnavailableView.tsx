"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

import { FloatingScene, type FloatingItem } from "@/components/FloatingScene";
import { Button } from "@/components/ui/button";
import type { BoardSummary } from "@/features/board/types";
import { useLocale, useTranslation } from "@/features/settings/hooks/useTranslation";
import { spring } from "@/lib/springs";
import { cn } from "@/lib/utils";
import { LOCALE_META } from "@/locales/registry";

const MAX_FLOATING = 6;

const SPOTS = [
    { x: 4, y: 8, angle: 10, speed: 1.3 },
    { x: 88, y: 12, angle: 100, speed: 1.6 },
    { x: 12, y: 88, angle: -80, speed: 1.5 },
    { x: 92, y: 84, angle: 190, speed: 1.4 },
    { x: 50, y: 4, angle: 165, speed: 1.7 },
    { x: 46, y: 96, angle: -15, speed: 1.35 },
];

const LINE_WIDTHS = ["w-full", "w-4/5", "w-full", "w-3/5"];

// shown by the board page instead of next's not-found (which stays stuck while the pathname is /board): the floating scene of the root 404, with the user's most recently edited boards (loaded on the server, so cards and text are in the first paint) as mini pages (tap opens one in-app, holding shows last edited + members), a single ghost page when they have none; back always renders and goes to /boards when there is no history.
export function BoardUnavailableView({ boardId, boards }: { boardId: string; boards: BoardSummary[] }) {
    const { t } = useTranslation("boards");
    const { t: tc } = useTranslation("common");
    const router = useRouter();
    const locale = useLocale();

    const dateFormat = useMemo(() => new Intl.DateTimeFormat(LOCALE_META[locale].tag, { dateStyle: "medium" }), [locale]);

    const isEmpty = boards.length === 0;

    const goBack = () => (window.history.length > 1 ? router.back() : router.push("/boards"));

    const recent = [...boards].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, MAX_FLOATING);

    const items: FloatingItem[] = isEmpty
        ? [{ key: "ghost", node: <MiniPage />, ...SPOTS[0] }]
        : recent.map((board, index) => {
            const lastEdited = t("folders.lastEdited", { date: dateFormat.format(new Date(board.updatedAt)) });

            return {
                key: board.id,
                node: (
                    <MiniPage
                        title={board.title}
                        openLabel={t("folders.openLink")}
                        owner={board.role === "owner"
                            ? t("folders.yourBoard")
                            : t("folders.ownersBoard", { name: board.ownerName || t("access.members.unknown") })}
                    />
                ),
                label: board.memberCount > 1 ? `${lastEdited} · ${t("folders.notFound.members", { count: board.memberCount })}` : lastEdited,
                onTap: () => router.push(`/board?document=${board.id}`),
                ...SPOTS[index],
            };
        });

    return (
        <FloatingScene className="h-full" items={items} pauseLabel={tc("notFound.pauseAnimation")}>
            <div className="flex flex-col gap-2">
                <h1 className="text-2xl font-semibold text-foreground">
                    <span className="sr-only">404 – </span>
                    {tc("notFound.oops")}
                </h1>
                <p className="text-base text-foreground">{t("folders.notFound.title")}</p>
                <p className="text-sm text-muted-foreground">
                    {t("folders.notFound.description")}
                    <br />
                    {t(isEmpty ? "folders.notFound.empty" : "folders.notFound.pick")}
                </p>
            </div>

            <code className="w-fit max-w-full break-all rounded-md border border-border/50 bg-muted/30 px-2 py-1 font-mono text-xs text-muted-foreground">
                {boardId}
            </code>

            <div className="flex items-center gap-2">
                <Button variant="outline" onClick={goBack}>
                    <ArrowLeft />
                    {tc("notFound.back")}
                </Button>
                <Button asChild>
                    <Link href="/boards">{t(isEmpty ? "folders.notFound.create" : "folders.notFound.back")}</Link>
                </Button>
            </div>
        </FloatingScene>
    );
}

// one floating board as a mini paper page: title and owner on top, placeholder lines as fake text, an open hint at the bottom, fades in once the boards arrive; without a title it is the dashed ghost page shown when the user has no boards.
function MiniPage({ title, owner, openLabel }: { title?: string; owner?: string; openLabel?: string }) {
    return (
        <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: title ? 1 : 0.6 }}
            transition={spring.slow}
            className={cn(
                "flex aspect-[3/4] w-24 select-none flex-col gap-2 rounded-xl border border-border/60 bg-surface-2 p-3 shadow-surface-2 md:w-36 md:p-4",
                !title && "border-dashed"
            )}
        >
            {title && (
                <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="line-clamp-2 text-xs font-semibold text-foreground md:text-sm">{title}</span>
                    <span className="truncate text-xs text-muted-foreground">{owner}</span>
                </div>
            )}
            <div className="mt-1 flex flex-col gap-1.5">
                {LINE_WIDTHS.map((width, index) => (
                    <span key={index} className={cn("h-1.5 rounded-full bg-muted", width)} />
                ))}
            </div>
            {openLabel && (
                <span className="mt-auto flex items-center gap-1 text-xs text-muted-foreground">
                    {openLabel}
                    <ArrowUpRight className="size-3" />
                </span>
            )}
        </motion.div>
    );
}
