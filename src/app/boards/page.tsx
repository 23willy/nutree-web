"use client";

import { motion } from "framer-motion";
import { NotebookPen } from "lucide-react";
import BoardFolders from "@/components/ui/board-folders";
import { MotionFooter } from "@/components/ui/MotionFooter";

export default function BoardsPage() {
    return (
        <div>
            <section className="relative min-h-[88vh] overflow-hidden">

                {/* Ambient orbs */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <motion.div
                        className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/[0.07] rounded-full filter blur-[140px]"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <motion.div
                        className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/6 rounded-full filter blur-[140px]"
                        animate={{ opacity: [1, 0.5, 1] }}
                        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
                    />
                </div>

                <div className="relative z-10 flex flex-col gap-6 p-6">

                    {/* Header */}
                    <motion.div
                        className="flex items-center gap-2.5"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                    >
                        <div className="flex size-8 items-center justify-center rounded-xl border border-border bg-foreground/3">
                            <NotebookPen className="size-3.5 text-foreground/40" strokeWidth={1.5} />
                        </div>
                        <h1 className="text-lg font-semibold text-foreground/90">Boards</h1>
                    </motion.div>

                    {/* Board selector */}
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
                    >
                        <BoardFolders />
                    </motion.div>

                </div>
            </section>

            <MotionFooter />
        </div>
    );
}