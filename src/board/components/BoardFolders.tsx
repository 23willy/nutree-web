"use client"

import { useMemo, useState } from "react"

import Link from "next/link"

import { AnimatePresence, motion } from "motion/react"

import { Lock, Plus, Trash2, Users } from "lucide-react"

import GooeySvgFilter from "@/components/fancy/filter/gooey-svg-filter"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import { useTranslation } from "@/core/settings/hooks/useTranslation"

import { useMounted } from "@/hooks/useMounted"

import { BOARDS, Board } from "@/data/boards"
import {slugifyBoardTitle} from "@/board/roomId";

export default function BoardFolders() {
    const { t } = useTranslation("boards")
    const [boards, setBoards] = useState<Board[]>(BOARDS)
    const mounted = useMounted()

    // Merge localStorage stats after mount only, to avoid an SSR/client hydration mismatch
    const displayBoards = useMemo(() => {
        if (!mounted) return boards
        return boards.map(b => {
            try {
                const stored = localStorage.getItem(`nutree:board-stats:${b.slug}`)
                if (!stored) return b
                const { words, chars } = JSON.parse(stored)
                return { ...b, wordCount: words, characterCount: chars }
            } catch {
                return b
            }
        })
    }, [mounted, boards])
    const [activeTab, setActiveTab] = useState(0)
    const [newTitle, setNewTitle] = useState("")
    const [newShared, setNewShared] = useState(false)
    const isAddTab = activeTab === boards.length
    const board = isAddTab ? null : displayBoards[activeTab]

    function handleCreate() {
        const title = newTitle.trim()
        const slug = slugifyBoardTitle(title);

        if (!title) {
            return;
        }

        if (!slug) {
            return;
        }

        const created: Board = { slug, title, description: "", lastEdited: "Just now", shared: newShared, wordCount: 0, characterCount: 0 }

        setBoards(prev => [...prev, created])
        setActiveTab(boards.length)
        setNewTitle("")
        setNewShared(false)
    }

    function handleDelete(index: number) {
        setBoards(prev => prev.filter((_, i) => i !== index))
        setActiveTab(prev => Math.min(prev, boards.length - 2))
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
                            key={b.slug}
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
                        {isAddTab ? (
                            <motion.div
                                key="add"
                                initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                                exit={{ opacity: 0, y: -30, filter: "blur(8px)" }}
                                transition={{ duration: 0.2, ease: "easeOut" }}
                                className="p-6 sm:p-8 md:p-10 h-full flex flex-col justify-between"
                            >
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between gap-4">
                                        <Input
                                            placeholder={t("folders.namePlaceholder")}
                                            value={newTitle}
                                            onChange={e => setNewTitle(e.target.value)}
                                            onKeyDown={e => e.key === "Enter" && handleCreate()}
                                            className="text-base sm:text-lg font-semibold border-0 border-b rounded-none px-0 bg-transparent shadow-none focus-visible:ring-0 placeholder:text-foreground/90 h-auto py-0"
                                            autoFocus
                                        />
                                        <button
                                            onClick={() => setNewShared(s => !s)}
                                            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-foreground/6 px-2.5 py-1 text-xs text-foreground/50 hover:bg-foreground/10 transition-colors"
                                        >
                                            {newShared ? (
                                                <><Users className="size-3" strokeWidth={1.5} /> {t("folders.shared")}</>
                                            ) : (
                                                <><Lock className="size-3" strokeWidth={1.5} /> {t("folders.private")}</>
                                            )}
                                        </button>
                                    </div>
                                    <p className="text-xs text-foreground/30 leading-relaxed">
                                        {newShared ? t("folders.sharedDesc") : t("folders.privateDesc")}
                                    </p>
                                </div>

                                <div className="flex items-center justify-end">
                                    <Button
                                        size="sm"
                                        onClick={handleCreate}
                                        disabled={!newTitle.trim()}
                                        className="text-sm font-medium"
                                    >
                                        {t("folders.createButton")}
                                    </Button>
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div
                                key={activeTab}
                                initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                                exit={{ opacity: 0, y: -30, filter: "blur(8px)" }}
                                transition={{ duration: 0.2, ease: "easeOut" }}
                                className="p-6 sm:p-8 md:p-10 h-full flex flex-col justify-between"
                            >
                                <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-4">
                                        <h2 className="text-base sm:text-lg font-semibold text-foreground/90 leading-snug">
                                            {board!.title}
                                        </h2>
                                        <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-foreground/6 px-2.5 py-1 text-xs text-foreground/50">
                                            {board!.shared ? (
                                                <><Users className="size-3" strokeWidth={1.5} /> {t("folders.shared")}</>
                                            ) : (
                                                <><Lock className="size-3" strokeWidth={1.5} /> {t("folders.private")}</>
                                            )}
                                        </span>
                                    </div>
                                    <p className="text-sm text-foreground/45 leading-relaxed">
                                        {board!.description}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4 text-xs text-foreground/30">
                                        <span>{board!.lastEdited}</span>
                                        <span>{board!.wordCount.toLocaleString()} {t("folders.words")}</span>
                                        <span>{board!.characterCount.toLocaleString()} {t("folders.chars")}</span>
                                        <button
                                            onClick={() => handleDelete(activeTab)}
                                            className="text-foreground/25 hover:text-red-400 transition-colors"
                                            aria-label={t("folders.deleteLabel")}
                                        >
                                            <Trash2 className="size-3.5" strokeWidth={1.5} />
                                        </button>
                                    </div>
                                    <Link
                                        href={`/board?room=${board!.slug}`}
                                        className="text-sm font-medium text-foreground/50 hover:text-foreground/90 transition-colors"
                                    >
                                        {t("folders.openLink")}
                                    </Link>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    )
}