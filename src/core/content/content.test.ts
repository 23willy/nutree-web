import { describe, it, expect } from "vitest";

import { LOCALES } from "@/locales/registry";
import { loadContentGroups } from "./content.server";

// English is complete by definition and each structure owns its section list, so the failures worth
// catching are a page the loader can't place (no order, a slug taken twice at the root), a text for a
// section the structure doesn't have, an english title missing, and a {placeholder} with no value.
// A lagging translation never fails. An unknown language file fails the load itself.

function placeholders(text: string | undefined): string[] {
    return [...(text ?? "").matchAll(/\{(\w+)}/g)].map((match) => match[1]);
}

describe("content", async () => {
    const groups = await loadContentGroups();
    const pages = groups.flatMap((group) => group.pages);

    it("gives every page a unique root slug", () => {
        const slugs = pages.map((page) => page.slug);
        expect(new Set(slugs).size).toBe(slugs.length);
    });

    for (const group of groups) {
        it(`${group.name}: orders its pages with distinct numbers`, () => {
            const orders = group.pages.map((page) => page.structure.order);
            expect(orders.every((order) => typeof order === "number")).toBe(true);
            expect(new Set(orders).size).toBe(orders.length);
        });
    }

    for (const { slug, structure, text } of pages) {
        it(`${slug}: english titles the page and every section of the structure`, () => {
            expect(text.English.title).toBeTruthy();

            for (const id of structure.sections) {
                expect(text.English.sections[id]?.title, id).toBeTruthy();
            }
        });

        for (const locale of LOCALES) {
            const localeText = text[locale];
            if (!localeText) continue;

            it(`${slug} (${locale}): only names sections the structure has`, () => {
                const unknown = Object.keys(localeText.sections ?? {}).filter((id) => !structure.sections.includes(id));
                expect(unknown).toEqual([]);
            });

            it(`${slug} (${locale}): every placeholder has a value`, () => {
                const strings = [
                    localeText.title,
                    localeText.subtitle,
                    ...Object.values(localeText.sections ?? {}).flatMap((section) => [section.title, section.body])
                ];
                const missing = strings.flatMap(placeholders).filter((name) => !(name in structure.values));
                expect(missing).toEqual([]);
            });
        }
    }
});
