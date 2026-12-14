"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import AuthCard from "@/features/auth/components/AuthCard";
import { useTranslation } from "@/features/settings/hooks/useTranslation";

type Props = {
    next: string;
    termsChanged: boolean;
    privacyChanged: boolean;
    acceptLegal: (formData: FormData) => Promise<void>;
};

export function LegalUpdateView({ next, termsChanged, privacyChanged, acceptLegal }: Props) {
    const { t } = useTranslation("common");

    return (
        <AuthCard title={t("legalUpdate.title")} subtitle={t("legalUpdate.subtitle")}>
            <form action={acceptLegal} className="px-8 py-6 flex flex-col gap-6">
                {termsChanged && (
                    <p className="text-sm text-muted-foreground">
                        {t("legalUpdate.terms")}{" "}
                        <Link href="/terms-of-service" className="underline">{t("footer.legal.terms-of-service")}</Link>.
                    </p>
                )}
                {privacyChanged && (
                    <p className="text-sm text-muted-foreground">
                        {t("legalUpdate.privacy")}{" "}
                        <Link href="/privacy" className="underline">{t("footer.legal.privacy")}</Link>.
                    </p>
                )}
                <input type="hidden" name="next" value={next}></input>
                <Button type="submit">{termsChanged ? t("legalUpdate.accept") : t("legalUpdate.gotIt")}</Button>
            </form>
        </AuthCard>
    );
}
