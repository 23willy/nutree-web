import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { BASE_LOCALE, LOCALE_META, LOCALES, messagesFor, resolveLocale, type Locale, type Namespace } from "./registry";

// English is developer-owned and complete by definition; every other locale is edited by
// translators and is allowed to lag. So the failures worth catching are the ones TypeScript
// cannot see inside an imported JSON value — a key that exists only in a translation, a key
// whose shape changed, a file that stopped being valid JSON. Those fail. Merely-missing keys
// are the supported state and never fail the suite.

const LOCALES_DIR = fileURLToPath(new URL("./", import.meta.url));

const TRANSLATED = LOCALES.filter((locale) => locale !== BASE_LOCALE);

// locale name to folder, the convention src/locales already follows.
function dirFor(locale: Locale): string {
    return join(LOCALES_DIR, locale.toLowerCase());
}

function namespacesOnDisk(locale: Locale): string[] {
    return readdirSync(dirFor(locale))
        .filter((file) => file.endsWith(".json"))
        .map((file) => file.slice(0, -5));
}

function readNamespace(locale: Locale, namespace: string): Record<string, unknown> {
    const raw = readFileSync(join(dirFor(locale), namespace + ".json"), "utf8");
    return JSON.parse(raw) as Record<string, unknown>;
}

// arrays and primitives are leaves: deepMerge replaces them wholesale, only plain objects recurse.
function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function kindOf(value: unknown): string {
    if (Array.isArray(value)) return "array";
    if (value === null) return "null";
    return typeof value;
}

// flattens a namespace to "folders.shared" -> "string" so two locales compare path by path.
function leafKinds(source: Record<string, unknown>, prefix = ""): Map<string, string> {
    const leaves = new Map<string, string>();

    for (const [key, value] of Object.entries(source)) {
        const path = prefix ? prefix + "." + key : key;

        if (isPlainObject(value)) {
            for (const [nested, kind] of leafKinds(value, path)) leaves.set(nested, kind);
        } else {
            leaves.set(path, kindOf(value));
        }
    }

    return leaves;
}

// walks a dotted path the way a call site would, to prove the merged object has no holes.
function resolvePath(source: Record<string, unknown>, path: string): unknown {
    return path.split(".").reduce<unknown>(
        (value, part) => (isPlainObject(value) ? value[part] : undefined),
        source,
    );
}

// ─── LOCALE_META ───────────────────────────────────────────────────────────

describe("LOCALE_META", () => {
    it("includes the base locale", () => {
        expect(LOCALES).toContain(BASE_LOCALE);
    });

    it("has a folder on disk for every locale it offers", () => {
        const missing = LOCALES.filter((locale) => !existsSync(dirFor(locale)));
        expect(missing).toEqual([]);
    });

    it("gives every locale a non-empty tag and endonym", () => {
        const incomplete = LOCALES.filter(
            (locale) => !LOCALE_META[locale].tag.trim() || !LOCALE_META[locale].endonym.trim(),
        );
        expect(incomplete).toEqual([]);
    });

    it("gives every locale a distinct tag, so browser matching is unambiguous", () => {
        const tags = LOCALES.map((locale) => LOCALE_META[locale].tag);
        expect(new Set(tags).size).toBe(tags.length);
    });
});

// ─── locale files ──────────────────────────────────────────────────────────

describe("locale files", () => {
    for (const locale of LOCALES) {
        it("parses every " + locale + " json file", () => {
            const broken: string[] = [];

            for (const namespace of namespacesOnDisk(locale)) {
                try {
                    readNamespace(locale, namespace);
                } catch (error) {
                    broken.push(namespace + ".json: " + (error as Error).message);
                }
            }

            expect(broken).toEqual([]);
        });
    }

    it("registers every namespace file the base locale has", () => {
        const unwired = namespacesOnDisk(BASE_LOCALE)
            .filter((namespace) => {
                try {
                    return messagesFor(BASE_LOCALE, namespace as Namespace) === undefined;
                } catch {
                    return true;
                }
            });

        expect(unwired).toEqual([]);
    });

    it("has no translated file without an english counterpart", () => {
        const base = new Set(namespacesOnDisk(BASE_LOCALE));
        const orphans = TRANSLATED.flatMap((locale) =>
            namespacesOnDisk(locale)
                .filter((namespace) => !base.has(namespace))
                .map((namespace) => locale + "/" + namespace + ".json"),
        );

        expect(orphans).toEqual([]);
    });
});

// ─── translations against english ──────────────────────────────────────────

describe("translations", () => {
    for (const locale of TRANSLATED) {
        it("adds no " + locale + " key that english does not have", () => {
            const unknown: string[] = [];

            for (const namespace of namespacesOnDisk(locale)) {
                const base = leafKinds(readNamespace(BASE_LOCALE, namespace));

                for (const path of leafKinds(readNamespace(locale, namespace)).keys()) {
                    if (!base.has(path)) unknown.push(namespace + "." + path);
                }
            }

            expect(unknown).toEqual([]);
        });

        it("never changes the shape of a value it translates into " + locale, () => {
            const mismatched: string[] = [];

            for (const namespace of namespacesOnDisk(locale)) {
                const base = leafKinds(readNamespace(BASE_LOCALE, namespace));

                for (const [path, kind] of leafKinds(readNamespace(locale, namespace))) {
                    const baseKind = base.get(path);
                    if (baseKind && baseKind !== kind) {
                        mismatched.push(namespace + "." + path + ": english " + baseKind + ", " + locale + " " + kind);
                    }
                }
            }

            expect(mismatched).toEqual([]);
        });

        it("ships no empty " + locale + " file", () => {
            const empty = namespacesOnDisk(locale).filter(
                (namespace) => leafKinds(readNamespace(locale, namespace)).size === 0,
            );

            expect(empty).toEqual([]);
        });
    }
});

// ─── messagesFor ───────────────────────────────────────────────────────────

describe("messagesFor", () => {
    it("returns the english object untouched for the base locale", () => {
        expect(messagesFor(BASE_LOCALE, "boards")).toEqual(readNamespace(BASE_LOCALE, "boards"));
    });

    it("returns the translation where one exists", () => {
        expect(messagesFor("German", "boards").folders.shared).toBe("Geteilt");
    });

    it("resolves every english key path after merging, so nothing renders blank", () => {
        for (const locale of TRANSLATED) {
            for (const namespace of namespacesOnDisk(BASE_LOCALE)) {
                const merged = messagesFor(locale, namespace as Namespace) as Record<string, unknown>;

                for (const path of leafKinds(readNamespace(BASE_LOCALE, namespace)).keys()) {
                    expect(resolvePath(merged, path), namespace + "." + path + " in " + locale).toBeDefined();
                }
            }
        }
    });

    it("falls back to english wholesale for a locale with no translations yet", () => {
        // a locale added to LOCALE_META before its files land misses every row of the table.
        const untranslated = messagesFor("French" as Locale, "boards");

        expect(untranslated).toEqual(readNamespace(BASE_LOCALE, "boards"));
    });

    it("replaces a translated array wholesale instead of merging it index by index", () => {
        const path = "faq.items.how-to-get-an-api-key.providers.openRouter.steps";
        const merged = messagesFor("German", "faq") as Record<string, unknown>;

        expect(resolvePath(merged, path)).toEqual(resolvePath(readNamespace("German", "faq"), path));
    });
});

// ─── coverage report ───────────────────────────────────────────────────────

// Missing keys are legal, so this never fails on an incomplete locale — but "legal" shouldn't
// mean "invisible", so the gaps are printed every run. The assertion only catches a locale that
// is registered and shipping files yet has translated nothing.
describe("coverage", () => {
    it("reports how much of the base locale each translation covers", () => {
        const lines: string[] = [];
        const untranslated: string[] = [];

        for (const locale of TRANSLATED) {
            const shipped = new Set(namespacesOnDisk(locale));
            const gaps: string[] = [];
            let total = 0;
            let translated = 0;

            for (const namespace of namespacesOnDisk(BASE_LOCALE)) {
                const base = leafKinds(readNamespace(BASE_LOCALE, namespace));
                total += base.size;

                if (!shipped.has(namespace)) {
                    gaps.push(namespace + " (no file)");
                    continue;
                }

                const done = leafKinds(readNamespace(locale, namespace));
                const hit = [...base.keys()].filter((path) => done.has(path)).length;
                translated += hit;

                if (hit < base.size) gaps.push(namespace + " " + hit + "/" + base.size);
            }

            if (translated === 0) untranslated.push(locale);

            const percent = total === 0 ? 0 : Math.round((translated / total) * 100);
            lines.push("  " + locale + ": " + percent + "% (" + translated + "/" + total + " keys)"
                + (gaps.length ? " — incomplete: " + gaps.join(", ") : " — complete"));
        }

        console.info(["", "translation coverage vs " + BASE_LOCALE, ...lines, ""].join("\n"));

        expect(untranslated).toEqual([]);
    });
});

// ─── resolveLocale ─────────────────────────────────────────────────────────

describe("resolveLocale", () => {
    it("passes an explicit locale through", () => {
        for (const locale of LOCALES) {
            expect(resolveLocale(locale)).toBe(locale);
        }
    });

    it("maps Default to the base locale", () => {
        expect(resolveLocale("Default")).toBe(BASE_LOCALE);
    });
});
