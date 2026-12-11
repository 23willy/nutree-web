"use client"

import { useEffect, useMemo, useState } from "react"

import Link from "next/link"

import { AnimatePresence, motion } from "motion/react"

import { Loader2, Lock, Plus, Trash2, Users } from "lucide-react"

import GooeySvgFilter from "@/components/fancy/filter/gooey-svg-filter"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import {useLocale, useTranslation} from "@/features/settings/hooks/useTranslation"
import { boardErrorKey, useBoards } from "@/features/board/hooks/useBoards";
import { useConfirmClick } from "@/features/board/hooks/useConfirmClick";
import { LOCALE_META } from "@/locales/registry";
import { MAX_OWNED_BOARDS } from "@/features/board/types";
import { Textarea } from "@/components/ui/textarea";
import { spring } from "@/lib/springs";
import { cn } from "@/lib/utils";

// panel swap on the ff moderate tier: in on the spring, out on its quicker exit tween
const PANEL_MOTION = {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0, transition: spring.moderate },
    exit: { opacity: 0, y: -8, transition: { type: "tween", ...spring.moderate.exit, ease: "easeIn" } },
} as const;

// the folder is an opaque floor surface so the gooey threshold keeps its edges crisp (a translucent fill blurs them)
const FOLDER_FILL = "bg-surface-0"

const PANEL_CLASS = "p-6 sm:p-8 md:p-10 h-full flex flex-col justify-between"

export default function BoardFolders() {
    const { t } = useTranslation("boards");
    const { rt } = useTranslation("feedback");
    const { boards, status, create, remove, refresh } = useBoards();

    const locale = useLocale();

    const dateFormat = useMemo(
        () => new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
            dateStyle: "medium",
            timeStyle: "short",
        }), [locale]
    );

    const [activeTab, setActiveTab] = useState(0);
    const [newTitle, setNewTitle] = useState("");
    const [newDescription, setNewDescription] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const { armed, confirmClick } = useConfirmClick();

    useEffect(() => {
        void refresh();

        function onVisible() {
            if (document.visibilityState === "visible") {
                void refresh();
            }
        }

        document.addEventListener("visibilitychange", onVisible);
        return () => document.removeEventListener("visibilitychange", onVisible);

    }, [refresh]);

    const canCreate = boards.filter(b => b.role === "owner").length < MAX_OWNED_BOARDS;
    const currentTab = Math.min(activeTab, canCreate ? boards.length : boards.length - 1);

    const isAddTab = canCreate && currentTab === boards.length;
    const board = isAddTab ? null : boards[currentTab] ?? null;

    async function handleCreate() {
        const title = newTitle.trim();

        if (!title || isCreating ) {
            return;
        }

        const index = boards.length;

        setIsCreating(true);
        setActionError(null);

        try {
            await create(title, newDescription.trim());
            setNewTitle("");
            setNewDescription("");
            setActiveTab(index);

        } catch (error) {
            setActionError(boardErrorKey(error));

        } finally {
            setIsCreating(false);
        }
    }

    async function handleDelete(index: number) {
        const target = boards[index];

        if (!target || isDeleting) {
            return;
        }

        setIsDeleting(true);
        setActionError(null);

        try {
            await remove(target.id);
            setActiveTab(Math.max(0, Math.min(index, boards.length - 2)));

        } catch (error) {
            setActionError(boardErrorKey(error));

        } finally {
            setIsDeleting(false);

        }
    }

    return (
        <div className="w-full">
            <GooeySvgFilter id="board-gooey" strength={12} />

            <div className="relative">
                {/* Gooey layer — colored shapes only, no text */}
                <div className="absolute inset-0" style={{ filter: "url(#board-gooey)" }}>
                    <div className="flex w-full">
                        {boards.map((_, index) => (
                            <div key={index} className="relative flex-1 min-w-0 h-12 sm:h-14">
                                {currentTab === index && (
                                    <motion.div
                                        layoutId="board-tab-indicator"
                                        className={cn("absolute inset-0", FOLDER_FILL)}
                                        transition={spring.moderate}
                                    />
                                )}
                            </div>
                        ))}
                        {canCreate && (
                            <div className="relative w-24 sm:w-28 h-12 sm:h-14">
                                {isAddTab && (
                                    <motion.div
                                        layoutId="board-tab-indicator"
                                        className={cn("absolute inset-0", FOLDER_FILL)}
                                        transition={spring.moderate}
                                    ></motion.div>
                                )}
                            </div>
                        )}
                    </div>
                    <div className={cn("w-full h-80 sm:h-104 md:h-128", FOLDER_FILL)} />
                </div>

                {/* Tab buttons — first in flow = top, no filter */}
                <div role="tablist" aria-label={t("heading")} className="relative flex w-full">
                    {boards.map((b, index) => (
                        <button
                            key={b.id}
                            role="tab"
                            aria-selected={currentTab === index}
                            onClick={() => setActiveTab(index)}
                            title={b.title}
                            className={cn(
                                "flex-1 min-w-0 h-12 sm:h-14 px-4 sm:px-6 rounded-t-xl outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                                "text-xs sm:text-sm font-medium transition-colors duration-80",
                                currentTab === index ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <span className="block truncate">{b.title}</span>
                        </button>
                    ))}
                    { canCreate && (
                        <button
                            role="tab"
                            aria-selected={isAddTab}
                            aria-label={t("folders.createButton")}
                            onClick={() => setActiveTab(boards.length)}
                            className={cn(
                                "w-24 sm:w-28 h-12 sm:h-14 flex items-center justify-center shrink-0 rounded-t-xl outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring transition-colors duration-80",
                                isAddTab ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <Plus className="size-4" />
                        </button>
                    )}
                </div>
                {/* Preview panel — positioned so it paints above the absolute folder layer */}
                <div className="relative w-full h-80 sm:h-104 md:h-128 overflow-hidden">
                    <AnimatePresence mode="popLayout">
                        {status === "idle" || status === "loading" ? (
                            <motion.div
                                key="loading"
                                {...PANEL_MOTION}
                                className="p-6 sm:p-8 md:p-10 h-full flex items-center justify-center gap-2 text-sm text-muted-foreground"
                            >
                                <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
                                {t("folders.loading")}
                            </motion.div>
                        ) : status === "error" ? (
                            <motion.div
                                key="error"
                                {...PANEL_MOTION}
                                className="p-6 sm:p-8 md:p-10 h-full flex flex-col items-center justify-center gap-3"
                            >
                                <p className="text-sm text-muted-foreground">{t("folders.error")}</p>
                                <Button size="sm" variant="outline" onClick={() => void refresh()}>
                                    {t("folders.retry")}
                                </Button>
                            </motion.div>
                        ) : isAddTab ? (
                            <motion.div key="add" {...PANEL_MOTION} className={PANEL_CLASS}>
                                <div className="flex min-h-0 flex-1 flex-col gap-4 pb-4">
                                    <Input
                                        placeholder={t("folders.namePlaceholder")}
                                        value={newTitle}
                                        onChange={e => setNewTitle(e.target.value)}
                                        onKeyDown={e => e.key === "Enter" && void handleCreate()}
                                        maxLength={100}
                                        disabled={isCreating}
                                        className="h-auto shrink-0 rounded-none bg-transparent px-0 pt-0 pb-2 ring-0 border-b border-border hover:bg-transparent focus:bg-transparent focus:border-foreground text-base sm:text-lg font-semibold text-foreground placeholder:text-muted-foreground"
                                        autoFocus
                                    />
                                    <Textarea
                                        placeholder={t("folders.descriptionPlaceholder")}
                                        value={newDescription}
                                        onChange={e => setNewDescription(e.target.value)}
                                        maxLength={500}
                                        disabled={isCreating}
                                        className="min-h-0 flex-1 resize-none rounded-none bg-transparent p-0 text-sm leading-relaxed text-foreground ring-0 hover:bg-transparent focus:bg-transparent"
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-4">
                                    {actionError ? (
                                        <span className="text-xs text-destructive">{rt(actionError)}</span>
                                    ) : (
                                        <p className="min-w-0 text-xs text-muted-foreground leading-relaxed">
                                            {boards.length === 0 ? t("folders.empty") : t("folders.privateDesc")}
                                        </p>
                                    )}
                                    <Button
                                        size="sm"
                                        onClick={() => void handleCreate()}
                                        disabled={!newTitle.trim() || isCreating}
                                        className="shrink-0 text-sm font-medium"
                                    >
                                        {isCreating ? (
                                            <>
                                                <Loader2 className="size-3.5 animate-spin" strokeWidth={1.5} />
                                                {t("folders.creating")}
                                            </>
                                        ) : (
                                            t("folders.createButton")
                                        )}
                                    </Button>
                                </div>
                            </motion.div>
                        ) : board ? (
                            <motion.div key={board.id} {...PANEL_MOTION} className={PANEL_CLASS}>
                                <div className="space-y-2">
                                    <p className="text-xs text-muted-foreground">
                                        {board.role === "owner"
                                            ? t("folders.yourBoard")
                                            : t("folders.ownersBoard", { name: board.ownerName || t("access.members.unknown") })}
                                    </p>
                                    <div className="flex items-start justify-between gap-4">
                                        <h2 className="text-base sm:text-lg font-semibold text-foreground leading-snug">
                                            {board.title}
                                        </h2>
                                        <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-xs text-muted-foreground">
                                              {board.memberCount > 1 ? (
                                                  <><Users className="size-3" strokeWidth={1.5} /> {t("folders.shared")}</>
                                              ) : (
                                                  <><Lock className="size-3" strokeWidth={1.5} /> {t("folders.private")}</>
                                              )}
                                          </span>
                                    </div>
                                    <p className="text-sm text-muted-foreground leading-relaxed">
                                        {board.description}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                        <span className="whitespace-nowrap">{board.wordCount.toLocaleString()} {t("folders.words")}</span>
                                        <span className="whitespace-nowrap">{board.characterCount.toLocaleString()} {t("folders.chars")}</span>
                                        <span className="whitespace-nowrap">{t("folders.lastEdited", { date: dateFormat.format(new Date(board.updatedAt)) })}</span>
                                        {board.role === "owner" && (
                                            <button
                                                onClick={() => {
                                                    if (confirmClick(board.id)) {
                                                        void handleDelete(currentTab);
                                                    }
                                                }}
                                                disabled={isDeleting}
                                                className={cn(
                                                    "inline-flex items-center gap-1 rounded-sm outline-none transition-colors duration-80 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                                                    armed === board.id ? "text-destructive" : "text-muted-foreground hover:text-destructive"
                                                )}
                                                aria-label={armed === board.id ? t("folders.deleteConfirm") : t("folders.deleteLabel")}
                                            >
                                                <Trash2 className="size-3.5" strokeWidth={1.5} />
                                                {armed === board.id && <span>{t("folders.deleteConfirm")}</span>}
                                            </button>
                                        )}
                                        {actionError && (
                                            <span className="text-destructive">{rt(actionError)}</span>
                                        )}
                                    </div>
                                    <Link
                                        href={`/board?document=${board.id}`}
                                        className="rounded-sm text-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                        {t("folders.openLink")}
                                    </Link>
                                </div>
                            </motion.div>
                        ) : null}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    )
}