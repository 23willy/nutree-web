"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { ArrowUpRight } from "lucide-react";
import { SubmitButton } from "@/components/SubmitButton";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/features/auth/auth.constants";
import { useLocale, useTranslation } from "@/features/settings/hooks/useTranslation";
import { LOCALE_META } from "@/locales/registry";
import { cn } from "@/lib/utils";

type Props = {
    next: string;
    termsChanged: boolean;
    privacyChanged: boolean;
    acceptLegal: (formData: FormData) => Promise<void>;
};

type Document = {
    name: string;
    date: string;
    tag: string;
    needsConsent: boolean;
    href: string;
};

const PAPER: CSSProperties = {
    background: "linear-gradient(180deg, #FFFDF9 0%, #F3F0E9 100%)",
    boxShadow: "inset 0 1px 0 rgb(255 253 249 / .9), 0 0 0 .5px rgb(20 17 14 / .1), 0 10px 26px -8px rgb(20 17 14 / .28)"
};

const LINE_WIDTHS = ["86%", "92%", "64%"];

function Sheet({ document, className, style }: { document: Document; className: string; style: CSSProperties }) {
    return (
        <Link
            href={document.href}
            target="_blank"
            className={cn("group absolute flex h-40 w-56 flex-col gap-4 rounded-2xl p-4 text-[#14110E] transition-transform duration-500 hover:-translate-y-2", className)}
            style={{ ...PAPER, ...style }}
        >
            <span className="flex items-baseline justify-between gap-3">
                <span className="text-[12.5px] font-[560]">{document.name}</span>
                <span className="shrink-0 font-mono text-[10px] tracking-wide text-[#14110E]/50">{document.date}</span>
            </span>
            <span className="flex flex-col gap-[9px]" aria-hidden="true">
                {LINE_WIDTHS.map((width, index) => (
                    <i key={width} className={cn("block rounded-[3px]", index === 0 ? "mb-1 h-[9px] bg-[#14110E]/14" : "h-[5px] bg-[#14110E]/8")} style={{ width }}></i>
                ))}
            </span>
            <span className="mt-auto flex items-center justify-between">
                <span
                    className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide",
                        document.needsConsent ? "border-[#2D6A4F]/40 text-[#2D6A4F]" : "border-[#14110E]/15 text-[#14110E]/50"
                    )}
                >
                    {document.tag}
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#14110E]/40 transition-colors group-hover:text-[#14110E]"></ArrowUpRight>
            </span>
        </Link>
    );
}

function AcceptButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
    const { pending } = useFormStatus();

    return (
        <SubmitButton pending={pending} pendingLabel={pendingLabel} className="w-auto self-start">
            {label}
        </SubmitButton>
    );
}

export function LegalUpdateView({ next, termsChanged, privacyChanged, acceptLegal }: Props) {
    const { t } = useTranslation("common");
    const locale = useLocale();

    function formatDate(version: string): string {
        return new Date(version.slice(0, 10)).toLocaleDateString(LOCALE_META[locale].tag, { day: "numeric", month: "short", year: "numeric" });
    }

    const documents: Document[] = [];

    if (privacyChanged) {
        documents.push({ name: t("footer.legal.privacy"), date: formatDate(PRIVACY_VERSION), tag: t("legalUpdate.forInfo"), needsConsent: false, href: "/privacy" });
    }

    if (termsChanged) {
        documents.push({ name: t("footer.legal.terms-of-service"), date: formatDate(TERMS_VERSION), tag: t("legalUpdate.needsConsent"), needsConsent: true, href: "/terms-of-service" });
    }

    return (
        <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background p-4">
            <div className="flex w-full max-w-2xl flex-col-reverse overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_48px_rgba(0,0,0,0.12)] md:flex-row">
                <form action={acceptLegal} className="flex flex-1 flex-col justify-center gap-8 p-8">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight hyphens-auto break-words md:text-3xl">{termsChanged ? t("legalUpdate.titleTerms") : t("legalUpdate.titlePrivacy")}</h1>
                        <p className="mt-3 text-sm text-muted-foreground">{t("legalUpdate.text")}</p>
                    </div>
                    <input type="hidden" name="next" value={next}></input>
                    <AcceptButton label={termsChanged ? t("legalUpdate.accept") : t("legalUpdate.gotIt")} pendingLabel={t("legalUpdate.pending")}></AcceptButton>
                </form>
                <div className="relative h-60 bg-surface-2 md:h-auto md:min-h-64 md:w-[300px]">
                    {documents.length === 1 && (
                        <Sheet document={documents[0]} className="top-10 left-1/2 -translate-x-1/2" style={{ rotate: "-3deg" }}></Sheet>
                    )}
                    {documents.length === 2 && (
                        <>
                            <Sheet document={documents[0]} className="top-8 left-1/2 -translate-x-[40%]" style={{ rotate: "6deg" }}></Sheet>
                            <Sheet document={documents[1]} className="top-14 left-1/2 -translate-x-[60%]" style={{ rotate: "-4deg" }}></Sheet>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
