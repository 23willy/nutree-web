"use client"

import {useEffect, useMemo, useState} from "react"

import Link from "next/link"

import { AnimatePresence, motion } from "motion/react"

import { Loader2, Lock, Plus, Trash2, Users } from "lucide-react"

import GooeySvgFilter from "@/components/fancy/filter/gooey-svg-filter"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import {useLocale, useTranslation} from "@/core/settings/hooks/useTranslation"
import { useBoards } from "@/board/hooks/useBoards";
import { useConfirmClick } from "@/board/hooks/useConfirmClick";
import {LOCALE_META} from "@/locales/registry";

const PANEL_MOTION = {
    initial: { opacity: 0, y: 30, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    exit: { opacity: 0, y: -30, filter: "blur(8px)" },
    transition: { duration: 0.2, ease: "easeOut" },
} as const;

const PANEL_CLASS = "p-6 sm:p-8 md:p-10 h-full flex flex-col justify-between"

export default function BoardFolders() {
    const { t } = useTranslation("boards");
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
    const [isCreating, setIsCreating] = useState(false);
    const [actionFailed, setActionFailed] = useState(false);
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

    const isAddTab = activeTab === boards.length;
    const board = isAddTab ? null : boards[activeTab] ?? null;


    async function handleCreate() {
        const title = newTitle.trim();

        if (!title || isCreating ) {
            return;
        }

        const index = boards.length;

        setIsCreating(true);
        setActionFailed(false);

        try {
            await create(title);
            setNewTitle("");
            setActiveTab(index);

            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            setActionFailed(true);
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
        setActionFailed(false);

        try {
            await remove(target.id);
            setActiveTab(Math.max(0, Math.min(index, boards.length - 2)));

            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            setActionFailed(true);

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
                            <div key={index} className="relative flex-1 h-12 sm:h-14">
                                {activeTab === index && (
                                    <motion.div
                                        layoutId="board-tab-indicator"
                                        className="absolute inset-0 bg-sidebar/70"
                                        transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    />
                                )}
                            </div>
                        ))}
                        <div className="relative w-12 sm:w-14 h-12 sm:h-14">
                            {isAddTab && (
                                <motion.div
                                    layoutId="board-tab-indicator"
                                    className="absolute inset-0 bg-sidebar/70"
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                />
                            )}
                        </div>
                    </div>
                    <div className="w-full h-56 sm:h-64 md:h-72 bg-sidebar/70" />
                </div>

                {/* Tab buttons — first in flow = top, no filter */}
                <div className="relative flex w-full">
                    {boards.map((b, index) => (
                        <button
                            key={b.id}
                            onClick={() => setActiveTab(index)}
                            className="flex-1 h-12 sm:h-14 px-4 sm:px-6"
                        >
                            <span className={`text-xs sm:text-sm font-medium transition-colors ${
                                activeTab === index
                                    ? "text-foreground/90"
                                    : "text-foreground/35 hover:text-foreground/60"
                            }`}>
                                {b.title}
                            </span>
                        </button>
                    ))}
                    <button
                        onClick={() => setActiveTab(boards.length)}
                        className="w-12 sm:w-14 h-12 sm:h-14 flex items-center justify-center shrink-0"
                    >
                        <Plus className={`size-4 transition-colors ${
                            isAddTab ? "text-foreground/70" : "text-foreground/30 hover:text-foreground/60"
                        }`} />
                    </button>
                </div>

                {/* Preview panel */}
                <div className="w-full h-56 sm:h-64 md:h-72 overflow-hidden">
                    <AnimatePresence mode="popLayout">
                        {status === "idle" || status === "loading" ? (
                            <motion.div
                                key="loading"
                                {...PANEL_MOTION}
                                className="p-6 sm:p-8 md:p-10 h-full flex items-center justify-center gap-2 text-sm text-foreground/35"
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
                                <p className="text-sm text-foreground/45">{t("folders.error")}</p>
                                <Button size="sm" variant="outline" onClick={() => void refresh()}>
                                    {t("folders.retry")}
                                </Button>
                            </motion.div>
                        ) : isAddTab ? (
                            <motion.div key="add" {...PANEL_MOTION} className={PANEL_CLASS}>
                                <div className="space-y-3">
                                    <Input
                                        placeholder={t("folders.namePlaceholder")}
                                        value={newTitle}
                                        onChange={e => setNewTitle(e.target.value)}
                                        onKeyDown={e => e.key === "Enter" && void handleCreate()}
                                        maxLength={100}
                                        disabled={isCreating}
                                        className="text-base sm:text-lg font-semibold border-0 border-b rounded-none px-0 bg-transparent shadow-none focus-visible:ring-0 placeholder:text-foreground/90 h-auto py-0"
                                        autoFocus
                                    />
                                    <p className="text-xs text-foreground/30 leading-relaxed">
                                        {boards.length === 0 ? t("folders.empty") : t("folders.privateDesc")}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between gap-4">
                                      <span className="text-xs text-red-400/80">
                                          {actionFailed ? t("folders.error") : ""}
                                      </span>
                                    <Button
                                        size="sm"
                                        onClick={() => void handleCreate()}
                                        disabled={!newTitle.trim() || isCreating}
                                        className="text-sm font-medium"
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
                                    <div className="flex items-start justify-between gap-4">
                                        <h2 className="text-base sm:text-lg font-semibold text-foreground/90 leading-snug">
                                            {board.title}
                                        </h2>
                                        <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-foreground/6 px-2.5 py-1 text-xs text-foreground/50">
                                              {board.memberCount > 1 ? (
                                                  <><Users className="size-3" strokeWidth={1.5} /> {t("folders.shared")}</>
                                              ) : (
                                                  <><Lock className="size-3" strokeWidth={1.5} /> {t("folders.private")}</>
                                              )}
                                          </span>
                                    </div>
                                    <p className="text-sm text-foreground/45 leading-relaxed">
                                        {board.description}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4 text-xs text-foreground/30">
                                        <span>{board.wordCount.toLocaleString()} {t("folders.words")}</span>
                                        <span>{board.characterCount.toLocaleString()} {t("folders.chars")}</span>
                                        <span>{t("folders.lastEdited", { date: dateFormat.format(new Date(board.updatedAt)) })}</span>
                                        {board.role === "owner" && (
                                            <button
                                                onClick={() => {
                                                    if (confirmClick(board.id)) {
                                                        void handleDelete(activeTab);
                                                    }
                                                }}
                                                disabled={isDeleting}
                                                className={`inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                                                    armed === board.id ? "text-red-400" : "text-foreground/25 hover:text-red-400"
                                                }`}
                                                aria-label={armed === board.id ? t("folders.deleteConfirm") : t("folders.deleteLabel")}
                                            >
                                                <Trash2 className="size-3.5" strokeWidth={1.5} />
                                                {armed === board.id && <span>{t("folders.deleteConfirm")}</span>}
                                            </button>
                                        )}
                                        {actionFailed && (
                                            <span className="text-red-400/80">{t("folders.error")}</span>
                                        )}
                                    </div>
                                    <Link
                                        href={`/board?room=${board.id}`}
                                        className="text-sm font-medium text-foreground/50 hover:text-foreground/90 transition-colors"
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