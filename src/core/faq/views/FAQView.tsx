"use client";

import faqContent from "@/data/views/faq/content.json";
import { FAQSection, type FAQData } from "@/core/faq/components/FAQSection";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { Header } from "@/components/nav/header";
import { MotionFooter } from "@/components/nav/MotionFooter";

interface FAQViewProps {
    initialCategory?: string;
    initialItem?: string;
}

export default function FAQView({ initialCategory, initialItem }: FAQViewProps) {
    const { t, translations } = useTranslation("faq");

    const data: FAQData = {
        title: t("faq.title"),
        subtitle: t("faq.subtitle"),
        categories: faqContent.categories.map((category) => ({
            id: category.id,
            label: t(`faq.categories.${category.id}.label`),
            items: category.items.map((itemId) => ({
                id: itemId,
                question: t(`faq.items.${itemId}.question`),
                answer: t(`faq.items.${itemId}.answer`),
                providers: itemId === "how-to-get-an-api-key"
                    ? translations.faq.items["how-to-get-an-api-key"].providers
                    : undefined,
            })),
        })),
        footer: {
            label: t("faq.footer.label"),
            ctaLabel: t("faq.footer.ctaLabel"),
            ctaHref: faqContent.footer.ctaHref,
        },
    };

    return (
        <div>
            <Header />
            <FAQSection data={data} initialCategory={initialCategory} initialItem={initialItem} />
            <MotionFooter />
        </div>
    );
}
