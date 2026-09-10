"use client";

import Link from "next/link";

import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { Button } from "@/components/ui/button";

export default function BoardNotFound() {
    const { t } = useTranslation("boards");

    return (
        <div className="flex h-full flex-col items-center justify-center gap-4">
            <h1 className="text-lg font-semibold text-foreground/90">{t("notFound.title")}</h1>
            <Button asChild variant="outline">
                <Link href="/boards">{t("notFound.back")}</Link>
            </Button>
        </div>
    )
}