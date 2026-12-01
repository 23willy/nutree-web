import FAQView from "@/features/faq/views/FAQView";

interface FAQPageProps {
    searchParams: Promise<{ category?: string; open?: string }>;
}

export default async function FAQPage({ searchParams }: FAQPageProps) {
    const { category, open } = await searchParams;
    return <FAQView initialCategory={category} initialItem={open} />;
}
