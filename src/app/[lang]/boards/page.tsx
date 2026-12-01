"use client";

import { motion } from "motion/react";
import BoardFolders from "@/features/board/components/BoardFolders";
import { ReceivedInvites } from "@/features/board/components/ReceivedInvites";
import { Footer } from "@/components/nav/Footer";
import { Header } from "@/components/nav/Header";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { spring } from "@/lib/springs";

export default function BoardsPage() {
    const { t } = useTranslation("boards");

    return (
        <div>
            <Header />
            <section className="relative min-h-[88vh] overflow-hidden">
                <div className="relative z-10 mx-auto flex w-full flex-col gap-6 p-6 md:w-5/6 lg:w-2/3">

                    {/* Header */}
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={spring.slow}
                    >
                        <h1 className="text-lg font-semibold text-foreground">{t("heading")}</h1>
                    </motion.div>

                    {/* Board selector */}
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...spring.slow, delay: 0.06 }}
                        className="flex flex-col gap-6"
                    >
                        <ReceivedInvites />
                        <BoardFolders />
                    </motion.div>

                </div>
            </section>

            <div className="w-full border-t border-border/60" />
            <Footer />
        </div>
    );
}