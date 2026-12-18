"use client";

import Link from "next/link";

import { LegalLinks } from "@/components/nav/Footer";
import { Button } from "@/components/ui/button";
import site from "@/content/site.json";
import { useRoutePathname, useTranslation } from "@/features/settings/hooks/useTranslation";

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "";
const MAX_MESSAGE_LENGTH = 500;

// shown when a page crashes: the 404's card and corners without photos, and only the header's wordmark. Reload and home load the page fresh, since next's retry would keep broken files from an old deploy.
export default function ErrorPage({ error }: { error: unknown }) {
    const { t } = useTranslation("common");
    const pathname = useRoutePathname();

    const message = error instanceof Error ? error.message : String(error);
    const errorId = error instanceof Error && "digest" in error ? String(error.digest) : "";

    const report = "path: " + pathname
        + "\napp-version: " + APP_VERSION
        + "\nerror-id: " + errorId
        + "\nerror: " + message.slice(0, MAX_MESSAGE_LENGTH);
    const reportHref = "mailto:" + site.values.email + "?subject=" + encodeURIComponent("Error") + "&body=" + encodeURIComponent(report);

    return (
        <div className="relative flex h-dvh items-center justify-center overflow-hidden bg-surface-1 px-4">
            <div className="absolute top-0 left-0 flex h-14 items-center px-6 md:px-12">
                <Link href="/dashboard" className="flex items-baseline gap-0">
                    <span className="text-base font-semibold text-foreground tracking-tight">nutree</span>
                    <span className="text-base text-brand">.</span>
                </Link>
            </div>

            <div className="flex max-w-md flex-col items-center gap-5 rounded-2xl border border-border/60 bg-surface-2/70 p-6 text-center">
                <div className="flex flex-col gap-2">
                    <h1 className="text-2xl font-semibold text-foreground">{t("notFound.oops")}</h1>
                    <p className="text-base text-foreground">{t("error.title")}</p>
                    <p className="text-sm text-muted-foreground">{t("error.description")}</p>
                </div>

                {errorId && (
                    <code className="w-fit max-w-full break-all rounded-md border border-border/50 bg-muted/30 px-2 py-1 font-mono text-xs text-muted-foreground">
                        {errorId}
                    </code>
                )}

                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={() => window.location.assign("/")}>{t("notFound.home")}</Button>
                    <Button onClick={() => window.location.reload()}>{t("error.reload")}</Button>
                </div>
            </div>

            <LegalLinks className="absolute bottom-12 left-4 h-7 md:bottom-6 md:left-6" />

            <div className="absolute right-4 bottom-4 flex h-7 items-center gap-3 text-xs text-muted-foreground md:right-6 md:bottom-6">
                {APP_VERSION && <span>v{APP_VERSION}</span>}
                <a
                    href={reportHref}
                    className="rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    {t("error.report")}
                </a>
            </div>
        </div>
    );
}
