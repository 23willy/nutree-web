import { cache } from "react";
import { unstable_cache } from "next/cache";
import { readdir, readFile } from "node:fs/promises";
import { basename, join, relative } from "node:path";
import { localeFromTag, type Locale } from "@/locales/registry";
import type { ContentGroup, ContentSource, ContentStructure, PartialContentSectionText, PartialContentText } from "@/features/content/content";

const CONTENT_DIR = join(process.cwd(), "src", "content");

export interface ContentFile {
    id: string;
    label: string;
    text: string;
}

interface PageFile extends ContentFile {
    group: string;
    slug: string;
    language: string;
}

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

function relativePath(path: string) {
    return relative(process.cwd(), path).replaceAll("\\", "/");
}

function parseJson(file: ContentFile) {
    try {
        return JSON.parse(file.text);
    } catch (error) {
        throw new Error(file.label + " is not valid JSON: " + (error as Error).message);
    }
}

async function readFolderFile(path: string, id: string): Promise<ContentFile> {
    return { id, label: relativePath(path), text: await readFile(path, "utf8") };
}

export async function readContentFolder(dir: string): Promise<ContentFile[]> {
    const files = [await readFolderFile(join(dir, "site.json"), "site")];

    for (const group of await folders(dir)) {
        for (const slug of await folders(join(dir, group))) {
            const names = (await readdir(join(dir, group, slug))).filter(visible);

            for (const name of names) {
                const id = group + "." + slug + "." + basename(name, ".json");
                files.push(await readFolderFile(join(dir, group, slug, name), id));
            }
        }
    }

    return files;
}

function toPageFile(file: ContentFile): PageFile {
    const parts = file.id.split(".");
    if (parts.length !== 3) throw new Error(file.label + " is not a page file (group.page.language)");

    return { ...file, group: parts[0], slug: parts[1], language: parts[2] };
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

// every string in a parsed file run through fill, keys and shape untouched, so a field the file leaves out stays out and still falls back to english
function mapStrings(value: unknown, fill: (text: string) => string): unknown {
    if (typeof value === "string") return fill(value);
    if (Array.isArray(value)) return value.map((item) => mapStrings(item, fill));
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapStrings(item, fill)]));
    }
    return value;
}

// fills every {name} in a language file from site.json's values - a name with no value stops the load
function fillValues(file: string, text: unknown, values: Record<string, string>) {
    return mapStrings(text, (value) =>
        value.replace(/\{([^{}]+)}/g, (_, name: string) => {
            if (Object.hasOwn(values, name)) return values[name];

            const known = Object.keys(values).map((key) => "{" + key + "}").join(", ");
            throw new Error(file + ": {" + name + "} has no value in site.json. Known: " + known);
        })
    );
}

// a section or subsection english doesnt have is usually a translated id and would never show, so it stops the load
function checkSections(file: string, text: PartialContentText, sections: ContentStructure["sections"]) {
    for (const [id, section] of Object.entries(text.sections ?? {})) {
        const known = sections.find((entry) => entry.id === id);
        if (!known) {
            throw new Error(file + ": section \"" + id + "\" isn't in English. English decides which sections exist: add it there first, or use the same id as English.");
        }

        for (const subId of Object.keys(section?.sections ?? {})) {
            if (!known.sections.includes(subId)) {
                throw new Error(file + ": subsection \"" + subId + "\" of section \"" + id + "\" isn't in English. English decides which subsections exist: add it there first, or use the same id as English.");
            }
        }
    }
}

function buildPage(group: string, slug: string, files: PageFile[], values: Record<string, string>): ContentSource {
    const text: Partial<Record<Locale, PartialContentText>> = {};
    const labelByLocale = new Map<Locale, string>();

    for (const file of files) {
        const locale = localeFromTag(file.language);
        if (!locale) throw new Error(file.label + " is not a known language file");

        const raw = parseJson(file);
        const sections = Object.entries<SectionSource>(raw.sections ?? {}).map(([id, section]) => [id, joinSection(section)]);

        text[locale] = fillValues(file.label, { ...raw, sections: Object.fromEntries(sections) }, values) as PartialContentText;
        labelByLocale.set(locale, file.label);
    }

    if (!text.English) throw new Error(group + "." + slug + ".en is missing: every page starts in English, the other languages translate it.");

    const sections = Object.entries(text.English.sections ?? {}).map(([id, section]) => ({ id, sections: Object.keys(section?.sections ?? {}) }));
    for (const [locale, label] of labelByLocale) checkSections(label, text[locale] ?? {}, sections);

    return { slug, structure: { sections }, text: text as ContentSource["text"] };
}

function buildGroup(name: string, files: PageFile[], site: Site): ContentGroup {
    const order = site.order?.[name] ?? [];
    const rank = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length);
    const slugs = [...new Set(files.map((file) => file.slug))];
    const pages = slugs.map((slug) => buildPage(name, slug, files.filter((file) => file.slug === slug), site.values));

    return { name, pages: pages.sort((a, b) => rank(a.slug) - rank(b.slug) || a.slug.localeCompare(b.slug)) };
}

// every group + its sections with its pages in site.jsons order
export function buildContentGroups(files: ContentFile[]): ContentGroup[] {
    const siteFile = files.find((file) => file.id === "site");
    if (!siteFile) throw new Error("site is missing");

    const site: Site = parseJson(siteFile);
    const pageFiles = files.filter((file) => file !== siteFile).map(toPageFile);
    if (pageFiles.length === 0) throw new Error("no pages, only site");
    const groupNames = [...new Set(pageFiles.map((file) => file.group))].sort();

    return groupNames.map((name) => buildGroup(name, pageFiles.filter((file) => file.group === name), site));
}

const loadBucketGroups = unstable_cache(
    async () => {
        const { readContentBucket } = await import("@/features/content/content.bucket.server");
        return buildContentGroups(await readContentBucket());
    },
    ["content-bucket"],
    { revalidate: 60 }
);

// content from appwrite bucket or local json, see CONTENT_SOURCE switch
export const loadContentGroups = cache(async (): Promise<ContentGroup[]> => {
    if (process.env.CONTENT_SOURCE === "bucket") return loadBucketGroups();
    return buildContentGroups(await readContentFolder(CONTENT_DIR));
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

// page with titles only for the sidebar and the next-page runway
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

// all groups with title-only pages for the sidebar
export const loadContentIndex = cache(async (): Promise<ContentGroup[]> =>
    (await loadContentGroups()).map((group) => ({ ...group, pages: group.pages.map(stripBodies) }))
);

// page by its slug with its group and the page after it
export async function findContentPage(slug: string) {
    for (const group of await loadContentGroups()) {
        const index = group.pages.findIndex((page) => page.slug === slug);
        if (index === -1) continue;

        const next = group.pages.length > 1 ? group.pages[(index + 1) % group.pages.length] : undefined;
        return { group, page: group.pages[index], next };
    }
}
