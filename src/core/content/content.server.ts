import { cache } from "react";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { LOCALE_META, type Locale } from "@/locales/registry";
import type { ContentGroup, ContentSource } from "@/core/content/content";

const CONTENT_DIR = join(process.cwd(), "src", "content");

const LOCALE_BY_FILE = Object.fromEntries(
    Object.entries(LOCALE_META).map(([locale, meta]) => [`${meta.tag}.json`, locale as Locale])
);

async function folders(dir: string): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

async function readJson(path: string) {
    return JSON.parse(await readFile(path, "utf8"));
}

async function loadPage(dir: string, slug: string): Promise<ContentSource> {
    const files = (await readdir(dir)).filter((file) => file !== "structure.json");
    const text: Record<string, unknown> = {};

    for (const file of files) {
        const locale = LOCALE_BY_FILE[file];
        if (!locale) throw new Error(`src/content: ${dir}/${file} is not a known language file`);
        text[locale] = await readJson(join(dir, file));
    }

    return { slug, structure: await readJson(join(dir, "structure.json")), text: text as ContentSource["text"] };
}

// every group folder under src/content with its pages sorted by their structure's order, read once per request (and at build for the static pages); a new folder is a new page, no code.
export const loadContentGroups = cache(async (): Promise<ContentGroup[]> => {
    const groups: ContentGroup[] = [];

    for (const name of await folders(CONTENT_DIR)) {
        const groupDir = join(CONTENT_DIR, name);
        const pages = await Promise.all((await folders(groupDir)).map((slug) => loadPage(join(groupDir, slug), slug)));
        groups.push({ name, pages: pages.sort((a, b) => a.structure.order - b.structure.order) });
    }

    return groups;
});

// a page by its slug (slugs are urls at the root, so unique across groups), with its group and the page after it, wrapping from the last back to the first.
export async function findContentPage(slug: string) {
    for (const group of await loadContentGroups()) {
        const index = group.pages.findIndex((page) => page.slug === slug);
        if (index === -1) continue;

        const next = group.pages.length > 1 ? group.pages[(index + 1) % group.pages.length] : undefined;
        return { group, page: group.pages[index], next };
    }
}
