import { describe, it, expect } from "vitest";
import { commands, resolveCommand } from "./index";
import { visibleCommands } from "@/core/llm/hooks/useChatInput";
import type { UserProfile } from "@/user/stores/UserStore";

// buildPrompt takes a profile but the current commands only interpolate args —
// an empty profile keeps the tests about the substitution itself.
const EMPTY_PROFILE: UserProfile = {
    name: null,
    age: null,
    gender: null,
    weight: null,
    height: null,
    activityLevel: null,
    selectedWeightGoal: null,
    nutritionGoals: [],
    diet: null,
    foodPreferences: { love: [], ratherNot: [], never: [] },
    servings: null,
    weeklyBudget: null,
};

const byPrefix = (prefix: string) => commands.find((c) => c.prefix === prefix)!;

// ─── resolveCommand ────────────────────────────────────────────────────────

describe("resolveCommand", () => {
    it("resolves a bare command with no arguments", () => {
        const resolved = resolveCommand("/macros");
        expect(resolved?.command.prefix).toBe("/macros");
        expect(resolved?.args).toBe("");
    });

    it("extracts the arguments after the prefix", () => {
        expect(resolveCommand("/macros chicken and rice")?.args).toBe("chicken and rice");
    });

    it("trims surrounding whitespace from the arguments", () => {
        expect(resolveCommand("/recipe   pasta  ")?.args).toBe("pasta");
    });

    it("returns null for plain messages", () => {
        expect(resolveCommand("how many calories are in an egg?")).toBeNull();
    });

    it("returns null for an unknown slash command", () => {
        expect(resolveCommand("/nonsense")).toBeNull();
    });

    // The match requires an exact prefix or a prefix followed by a space, so a
    // longer word starting with a command name is a normal message, not a command.
    it("does not match a prefix that runs into a longer word", () => {
        expect(resolveCommand("/macroscopic")).toBeNull();
    });

    // /export is hidden from the palette but the toolbar button still resolves it.
    it("resolves hidden commands", () => {
        expect(resolveCommand("/export")?.command.prefix).toBe("/export");
    });
});

// ─── buildPrompt ───────────────────────────────────────────────────────────

describe("buildPrompt", () => {
    it("substitutes the arguments into the prompt", () => {
        const prompt = byPrefix("/macros").buildPrompt({ args: "two eggs", profile: EMPTY_PROFILE });

        expect(prompt).toContain("two eggs");
        expect(prompt).not.toContain("{{args}}");
    });

    it("falls back to the command's default arguments when none are given", () => {
        const prompt = byPrefix("/mealplan").buildPrompt({ args: "", profile: EMPTY_PROFILE });

        expect(prompt).toContain("7 days");
        expect(prompt).not.toContain("{{args}}");
    });

    it("leaves no placeholder behind for any command", () => {
        for (const cmd of commands) {
            const prompt = cmd.buildPrompt({ args: "anything", profile: EMPTY_PROFILE });
            expect(prompt, `${cmd.prefix} still contains {{args}}`).not.toContain("{{args}}");
        }
    });
});

// ─── registry invariants ───────────────────────────────────────────────────
// commands.json is assembled at import time; these guard the config against
// drifting away from what the UI expects.

describe("command registry", () => {
    it("gives every command an icon", () => {
        // An icon name missing from the registry in commands/index.tsx silently
        // resolves to null and renders an empty slot in the palette.
        for (const cmd of commands) {
            expect(cmd.icon, `${cmd.prefix} has no registered icon`).not.toBeNull();
        }
    });

    it("starts every prefix with a slash", () => {
        for (const cmd of commands) {
            expect(cmd.prefix.startsWith("/")).toBe(true);
        }
    });

    it("keeps prefixes unique", () => {
        const prefixes = commands.map((c) => c.prefix);
        expect(new Set(prefixes).size).toBe(prefixes.length);
    });
});

// ─── visibleCommands ───────────────────────────────────────────────────────
// The palette, its keyboard navigation and the empty-state chips all index this
// list. Indexing the full `commands` array instead let ArrowDown reach hidden
// /export, which highlighted no row and inserted itself into the input on Enter.

describe("visibleCommands", () => {
    it("excludes hidden commands", () => {
        expect(visibleCommands.some((c) => c.hidden)).toBe(false);
        expect(visibleCommands.some((c) => c.prefix === "/export")).toBe(false);
    });

    it("keeps every command that is not hidden", () => {
        expect(visibleCommands).toHaveLength(commands.filter((c) => !c.hidden).length);
    });

    it("resolves every reachable index to a visible command", () => {
        // Mirrors what ArrowDown/ArrowUp can reach: 0 .. length - 1
        for (let index = 0; index < visibleCommands.length; index++) {
            expect(visibleCommands[index]).toBeDefined();
            expect(visibleCommands[index].hidden).toBe(false);
        }
    });
});