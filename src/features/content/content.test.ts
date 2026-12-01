import { describe, it, expect } from "vitest";

import { loadContentGroups } from "./content.server";

// the loader itself rejects what an editor gets wrong (broken json, unknown sections, placeholders
// without a value), so loading every page is the test; slugs are urls at the root and must not repeat
// across groups.

describe("content", () => {
    it("loads every page", async () => {
        const pages = (await loadContentGroups()).flatMap((group) => group.pages);
        const slugs = pages.map((page) => page.slug);

        expect(pages.length).toBeGreaterThan(0);
        expect(new Set(slugs).size).toBe(slugs.length);
    });
});
