"use client";

import { motion } from "framer-motion";
import BoardFolders from "@/components/ui/board-folders";
import { MotionFooter } from "@/components/ui/MotionFooter";

export default function BoardsPage() {
    return (
        <div>
            <section className="relative min-h-[88vh] overflow-hidden">
                <div className="relative z-10 flex flex-col gap-6 p-6">

                    {/* Header */}
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                    >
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

            <div className="w-full border-t border-border/60" />
            <MotionFooter />
        </div>
    );
}