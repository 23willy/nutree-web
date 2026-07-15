"use client";

import { JSX } from "react";
import {Skeleton} from "@/components/ui/skeleton";

export type ContentItem =
    | { type: "paragraph"; text: string }
    | { type: "heading"; level: 1 | 2 | 3; text: string }
    | { type: "link"; href: string; text: string };

interface RenderProps {
    item: ContentItem;
    t: (key: string) => string;
    isLoading?: boolean;
}

const renderers = {
    paragraph: (item: Extract<ContentItem, {type: "paragraph"}>, t: (k: string) => string) => (
        <p className="mb-2 text-sm text-muted-foreground whitespace-pre-line">
            {t(item.text)}
        </p>
    ),
    heading: (item: Extract<ContentItem, {type: "heading"}>, t: (k: string) => string) => {
        const Tag = `h${item.level}` as keyof JSX.IntrinsicElements;
        return <Tag className="mt-6 mb-2 font-semibold tracking-tight">{t(item.text)}</Tag>;
    },
    link: (item: Extract<ContentItem, {type: "link"}>, t: (k: string) => string) => (
        <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-4"
        >
            {t(item.text)}
        </a>
    )
};

const skeletionRenderers = {
    paragraph: () => (
        <div className="space-y-2 mb-4">
            <Skeleton className="h-4 w-full"></Skeleton>
            <Skeleton className="h-4 w-[90%]"></Skeleton>
            <Skeleton className="h-4 w-[60%]"></Skeleton>
        </div>
    ),
    heading: (item: Extract<ContentItem, {type: "heading"}>) => {
        const heightClass = item.level === 1 ? "h-8" : item.level === 2 ? "h-7" : "h-6";
        return <Skeleton className={`mt-6 mb-2 w-1/3 ${heightClass}`}></Skeleton>;
    },
    link: () => (
        <Skeleton className="h-4 w-24 inline-block"></Skeleton>
    )
}


export default function RenderContentItem({item, t, isLoading}: RenderProps) {
    if (isLoading) {
        switch (item.type) {
            case "paragraph":
                return skeletionRenderers.paragraph();
            case "heading":
                return skeletionRenderers.heading(item);
            case "link":
                return skeletionRenderers.link();
            default:
                return <Skeleton className="h-4 w-full"></Skeleton>;
        }
    }
    switch (item.type) {
        case "paragraph":
            return renderers.paragraph(item, t);
        case "heading":
            return renderers.heading(item, t);
        case "link":
            return renderers.link(item, t);
        default:
            return null;
    }
}