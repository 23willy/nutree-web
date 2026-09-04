"use client";

import { JSX } from "react";

export type ContentItem =
    | { type: "paragraph"; text: string }
    | { type: "heading"; level: 1 | 2 | 3; text: string }
    | { type: "link"; href: string; text: string };

interface RenderProps {
    item: ContentItem;
    t: (key: string) => string;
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

export default function RenderContentItem({item, t}: RenderProps) {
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