"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import Link from "next/link"
import { Lock, Plus, Users } from "lucide-react"
import GooeySvgFilter from "@/components/fancy/filter/gooey-svg-filter"
import { BOARDS } from "@/data/boards"

export default function BoardFolders() {
    const [activeTab, setActiveTab] = useState(0)
    const isAddTab = activeTab === BOARDS.length
    const board = isAddTab ? null : BOARDS[activeTab]

    return (
        <div className="w-full">
            <GooeySvgFilter id="board-gooey" strength={12} />

            <div className="relative">
                {/* Gooey layer — colored shapes only, no text */}
                <div className="absolute inset-0" style={{ filter: "url(#board-gooey)" }}>
                    <div className="flex w-full">
                        {BOARDS.map((_, index) => (
                            <div key={index} className="relative flex-1 h-12 sm:h-14">
                                {activeTab === index && (
                                    <motion.div
                                        layoutId="board-tab-indicator"
                                        className="absolute inset-0 bg-muted"
                                        transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    />
                                )}
                            </div>
                        ))}
                        <div className="relative w-12 sm:w-14 h-12 sm:h-14">
                            {isAddTab && (
                                <motion.div
                                    layoutId="board-tab-indicator"
                                    className="absolute inset-0 bg-muted"
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                />
                            )}
                        </div>
                    </div>
                    <div className="w-full h-56 sm:h-64 md:h-72 bg-muted" />
                </div>

                {/* Tab buttons — first in flow = top, no filter */}
                <div className="relative flex w-full">
                    {BOARDS.map((b, index) => (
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
                        onClick={() => setActiveTab(BOARDS.length)}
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
                                className="h-full flex flex-col items-center justify-center gap-3 text-center"
                            >
                                <div className="flex size-10 items-center justify-center rounded-2xl border border-border bg-foreground/3">
                                    <Plus className="size-4 text-foreground/30" strokeWidth={1.5} />
                                </div>
                                <p className="text-sm text-foreground/40">New board</p>
                                <p className="text-xs text-foreground/25">Boards are shared collaborative workspaces.</p>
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
                                                <><Users className="size-3" strokeWidth={1.5} /> Shared</>
                                            ) : (
                                                <><Lock className="size-3" strokeWidth={1.5} /> Private</>
                                            )}
                                        </span>
                                    </div>
                                    <p className="text-sm text-foreground/45 leading-relaxed">
                                        {board!.description}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="flex gap-4 text-xs text-foreground/30">
                                        <span>{board!.lastEdited}</span>
                                        <span>{board!.wordCount.toLocaleString()} words</span>
                                    </div>
                                    <Link
                                        href={`/board?room=${board!.slug}`}
                                        className="text-sm font-medium text-foreground/50 hover:text-foreground/90 transition-colors"
                                    >
                                        Open →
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