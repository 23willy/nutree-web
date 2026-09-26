"use client";

import { motion } from "framer-motion";
import BoardFolders from "@/board/components/BoardFolders";
import { ReceivedInvites } from "@/board/components/ReceivedInvites";
import { MotionFooter } from "@/components/nav/MotionFooter";
import { Header } from "@/components/nav/header";
import { useTranslation } from "@/core/settings/hooks/useTranslation";

export default function BoardsPage() {
    const { t } = useTranslation("boards");

    return (
        <div>
            <Header />
            <section className="relative min-h-[88vh] overflow-hidden">
                <div className="relative z-10 mx-auto flex w-full flex-col gap-6 p-6 md:w-5/6 lg:w-2/3">

                    {/* Header */}
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                    >
                        <h1 className="text-lg font-semibold text-foreground/90">{t("heading")}</h1>
                    </motion.div>

                    {/* Board selector */}
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
                        className="flex flex-col gap-6"
                    >
                        <ReceivedInvites />
                        <BoardFolders />
                    </motion.div>

                </div>
            </section>

            <div className="w-full border-t border-border/60" />
            <MotionFooter />
        </div>
    );
}