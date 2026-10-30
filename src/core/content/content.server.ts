import { cache } from "react";
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { LOCALE_META, type Locale } from "@/locales/registry";
import type { ContentGroup, ContentSource, ContentStructure, PartialContentSectionText, PartialContentText } from "@/core/content/content";

const CONTENT_DIR = join(process.cwd(), "src", "content");

const LOCALE_BY_FILE = Object.fromEntries(
    Object.entries(LOCALE_META).map(([locale, meta]) => [`${meta.tag}.json`, locale as Locale])
);

// src/content/site.json: everything that is the same in every language, the {placeholder} values and each group's page order.
interface Site {
    values: Record<string, string>;
    order?: Record<string, string[]>;
}

// a body as written: one string, or a list of paragraphs where a nested list keeps its lines together (an address, a bullet list).
type BodySource = string | (string | string[])[];

// a section as written: its own body, then optional subsections that each have a title and a body.
interface SectionSource {
    title?: string;
    body?: BodySource;
    sections?: Record<string, { title?: string; body?: BodySource }>;
}

// a hidden file (.DS_Store from finder, editor swap files) is never content.
const visible = (name: string) => !name.startsWith(".");

async function folders(dir: string): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries.filter((entry) => entry.isDirectory() && visible(entry.name)).map((entry) => entry.name);
}

function shown(path: string) {
    return relative(process.cwd(), path).replaceAll("\\", "/");
}

async function readJson(path: string) {
    const raw = await readFile(path, "utf8");

    try {
        return JSON.parse(raw);
    } catch (error) {
        throw new Error(`${shown(path)} is not valid JSON: ${(error as Error).message}`);
    }
}

function joinBody(body: BodySource): string {
    if (!Array.isArray(body)) return body;
    return body.map((block) => (Array.isArray(block) ? block.join("\n") : block)).join("\n\n");
}

function withJoinedBody<T extends { body?: BodySource }>(section: T) {
    return section.body === undefined ? section : { ...section, body: joinBody(section.body) };
}

function joinSection(section: SectionSource) {
    if (!section.sections) return withJoinedBody(section);

    const sections = Object.fromEntries(Object.entries(section.sections).map(([id, sub]) => [id, withJoinedBody(sub)]));
    return { ...withJoinedBody(section), sections };
}

// every string in a parsed file run through fill, keys and shape untouched, so a field the file leaves out stays out and still falls back to english.
function mapStrings(value: unknown, fill: (text: string) => string): unknown {
    if (typeof value === "string") return fill(value);
    if (Array.isArray(value)) return value.map((item) => mapStrings(item, fill));
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapStrings(item, fill)]));
    }
    return value;
}

// fills every {name} in a language file from site.json's values; a name with no value (a typo, a translated name) stops the load instead of showing raw on the page.
function fillValues(file: string, text: unknown, values: Record<string, string>) {
    return mapStrings(text, (value) =>
        value.replace(/\{([^{}]+)}/g, (_, name: string) => {
            if (Object.hasOwn(values, name)) return values[name];

            const known = Object.keys(values).map((key) => `{${key}}`).join(", ");
            throw new Error(`${file}: {${name}} has no value in src/content/site.json. Known: ${known}`);
        })
    );
}

// a section or subsection english doesn't have is usually a translated id and would never show, so it stops the load.
function checkSections(file: string, text: PartialContentText, sections: ContentStructure["sections"]) {
    for (const [id, section] of Object.entries(text.sections ?? {})) {
        const known = sections.find((entry) => entry.id === id);
        if (!known) {
            throw new Error(`${file}: section "${id}" isn't in en.json. English decides which sections exist: add it there first, or use the same id as en.json.`);
        }

        for (const subId of Object.keys(section?.sections ?? {})) {
            if (!known.sections.includes(subId)) {
                throw new Error(`${file}: subsection "${subId}" of section "${id}" isn't in en.json. English decides which subsections exist: add it there first, or use the same id as en.json.`);
            }
        }
    }
}

async function loadPage(dir: string, slug: string, values: Record<string, string>): Promise<ContentSource> {
    const text: Partial<Record<Locale, PartialContentText>> = {};
    const files = new Map<Locale, string>();

    for (const file of (await readdir(dir)).filter(visible)) {
        const path = join(dir, file);
        const locale = LOCALE_BY_FILE[file];
        if (!locale) throw new Error(`${shown(path)} is not a known language file`);

        const raw = await readJson(path);
        const sections = Object.entries<SectionSource>(raw.sections ?? {}).map(([id, section]) => [id, joinSection(section)]);

        text[locale] = fillValues(shown(path), { ...raw, sections: Object.fromEntries(sections) }, values) as PartialContentText;
        files.set(locale, path);
    }

    if (!text.English) throw new Error(`${shown(dir)} has no en.json: every page starts in English, the other languages translate it.`);

    const sections = Object.entries(text.English.sections ?? {}).map(([id, section]) => ({ id, sections: Object.keys(section?.sections ?? {}) }));
    for (const [locale, path] of files) checkSections(shown(path), text[locale] ?? {}, sections);

    return { slug, structure: { sections }, text: text as ContentSource["text"] };
}

// every group folder under src/content with its pages in site.json's order (unlisted pages after, alphabetical) and their sections in en.json's order, read once per request (and at build for the static pages); a new folder is a new page, no code.
export const loadContentGroups = cache(async (): Promise<ContentGroup[]> => {
    const site: Site = await readJson(join(CONTENT_DIR, "site.json"));
    const groups: ContentGroup[] = [];

    for (const name of await folders(CONTENT_DIR)) {
        const groupDir = join(CONTENT_DIR, name);
        const order = site.order?.[name] ?? [];
        const rank = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length);
        const pages = await Promise.all((await folders(groupDir)).map((slug) => loadPage(join(groupDir, slug), slug, site.values)));

        groups.push({ name, pages: pages.sort((a, b) => rank(a.slug) - rank(b.slug) || a.slug.localeCompare(b.slug)) });
    }

    return groups;
});

function titlesOf(section: PartialContentSectionText | undefined): PartialContentSectionText {
    const sections = section?.sections && Object.fromEntries(
        Object.entries(section.sections).map(([id, sub]) => [id, sub?.title !== undefined ? { title: sub.title } : {}])
    );

    return {
        ...(section?.title !== undefined && { title: section.title }),
        ...(sections && { sections })
    };
}

// a page with only what navigation shows (its title, its section and subsection titles, per language), so the sidebar and the runway don't ship every body in every language.
export function stripBodies({ slug, structure, text }: ContentSource): ContentSource {
    const stripped = Object.fromEntries(
        Object.entries(text).map(([locale, localeText]) => [
            locale,
            {
                ...(localeText?.title !== undefined && { title: localeText.title }),
                sections: Object.fromEntries(
                    Object.entries(localeText?.sections ?? {}).map(([id, section]) => [id, titlesOf(section)])
                )
            }
        ])
    );

    return { slug, structure, text: stripped as ContentSource["text"] };
}

// every group like loadContentGroups, each page stripped to its titles, for the sidebar every content page carries.
export const loadContentIndex = cache(async (): Promise<ContentGroup[]> =>
    (await loadContentGroups()).map((group) => ({ ...group, pages: group.pages.map(stripBodies) }))
);

// a page by its slug (slugs are urls at the root, so unique across groups), with its group and the page after it, wrapping from the last back to the first.
export async function findContentPage(slug: string) {
    for (const group of await loadContentGroups()) {
        const index = group.pages.findIndex((page) => page.slug === slug);
        if (index === -1) continue;

        const next = group.pages.length > 1 ? group.pages[(index + 1) % group.pages.length] : undefined;
        return { group, page: group.pages[index], next };
    }
}
