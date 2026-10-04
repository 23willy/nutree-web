"use client"

import { useEffect, useMemo, useState } from "react"

import Link from "next/link"

import { AnimatePresence, motion } from "motion/react"

import { Loader2, Lock, Plus, Trash2, Users } from "lucide-react"

import GooeySvgFilter from "@/components/fancy/filter/gooey-svg-filter"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import {useLocale, useTranslation} from "@/core/settings/hooks/useTranslation"
import { boardErrorKey, useBoards } from "@/board/hooks/useBoards";
import { useConfirmClick } from "@/board/hooks/useConfirmClick";
import { LOCALE_META } from "@/locales/registry";
import { MAX_OWNED_BOARDS } from "@/board/types";
import { Textarea } from "@/components/ui/textarea";

const PANEL_MOTION = {
    initial: { opacity: 0, y: 30, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    exit: { opacity: 0, y: -30, filter: "blur(8px)" },
    transition: { duration: 0.2, ease: "easeOut" },
} as const;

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
                                        className="absolute inset-0 bg-sidebar/70"
                                        transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    />
                                )}
                            </div>
                        ))}
                        {canCreate && (
                            <div className="relative w-24 sm:w-28 h-12 sm:h-14">
                                {isAddTab && (
                                    <motion.div
                                        layoutId="board-tab-indicator"
                                        className="absolute inset-0 bg-sidebar/70"
                                        transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    ></motion.div>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="w-full h-80 sm:h-104 md:h-128 bg-sidebar/70" />
                </div>

                {/* Tab buttons — first in flow = top, no filter */}
                <div className="relative flex w-full">
                    {boards.map((b, index) => (
                        <button
                            key={b.id}
                            onClick={() => setActiveTab(index)}
                            title={b.title}
                            className="flex-1 min-w-0 h-12 sm:h-14 px-4 sm:px-6"
                        >
                            <span className={`block truncate text-xs sm:text-sm font-medium transition-colors ${
                                currentTab === index
                                    ? "text-foreground/90"
                                    : "text-foreground/35 hover:text-foreground/60"
                            }`}>
                                {b.title}
                            </span>
                        </button>
                    ))}
                    { canCreate && (
                        <button
                            onClick={() => setActiveTab(boards.length)}
                            className="w-24 sm:w-28 h-12 sm:h-14 flex items-center justify-center shrink-0"
                        >
                            <Plus className={`size-4 transition-colors ${
                                isAddTab ? "text-foreground/70" : "text-foreground/30 hover:text-foreground/60"
                            }`} />
                        </button>
                    )}
                </div>
                {/* Preview panel */}
                <div className="w-full h-80 sm:h-104 md:h-128 overflow-hidden">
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
                                <div className="flex min-h-0 flex-1 flex-col gap-4 pb-4">
                                    <Input
                                        placeholder={t("folders.namePlaceholder")}
                                        value={newTitle}
                                        onChange={e => setNewTitle(e.target.value)}
                                        onKeyDown={e => e.key === "Enter" && void handleCreate()}
                                        maxLength={100}
                                        disabled={isCreating}
                                        className="h-auto shrink-0 border-0 border-b rounded-none bg-transparent px-0 pt-0 pb-2 text-base sm:text-lg font-semibold shadow-none focus-visible:ring-0 placeholder:text-foreground/90"
                                        autoFocus
                                    />
                                    <Textarea
                                        placeholder={t("folders.descriptionPlaceholder")}
                                        value={newDescription}
                                        onChange={e => setNewDescription(e.target.value)}
                                        maxLength={500}
                                        disabled={isCreating}
                                        className="min-h-0 flex-1 resize-none border-0 rounded-none bg-transparent p-0 text-sm leading-relaxed text-foreground/70 shadow-none focus-visible:ring-0"
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-4">
                                    {actionError ? (
                                        <span className="text-xs text-red-400/80">{rt(actionError)}</span>
                                    ) : (
                                        <p className="min-w-0 text-xs text-foreground/30 leading-relaxed">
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
                                    <p className="text-xs text-foreground/35">
                                        {board.role === "owner"
                                            ? t("folders.yourBoard")
                                            : t("folders.ownersBoard", { name: board.ownerName || t("access.members.unknown") })}
                                    </p>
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
                                                        void handleDelete(currentTab);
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
                                        {actionError && (
                                            <span className="text-red-400/80">{rt(actionError)}</span>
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