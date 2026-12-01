import { notFound } from "next/navigation";
import ContentPageView from "@/features/content/views/ContentPageView";
import { findContentPage, loadContentGroups, stripBodies } from "@/features/content/content.server";

// only the page folders under src/content exist: they are prebuilt, every other top-level path 404s instead of rendering here.
export const dynamicParams = false;

export async function generateStaticParams() {
    return (await loadContentGroups()).flatMap((group) => group.pages.map((page) => ({ slug: page.slug })));
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
    const found = await findContentPage((await params).slug);
    if (!found) notFound();

    return <ContentPageView source={found.page} nextSource={found.next && stripBodies(found.next)} />;
}
