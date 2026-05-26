import commandsConfig from "@/data/commands.json";
import { Zap, CalendarDays, ChefHat, ShoppingCart, Refrigerator, type LucideProps } from "lucide-react";
import type { FC } from "react";
import type { CommandDefinition, CommandContext } from "./types";

// ─── Icon registry ────────────────────────────────────────────────────────────
// Add an entry here when adding a new command that uses a new icon.
const iconMap: Record<string, FC<LucideProps>> = {
    Zap,
    CalendarDays,
    ChefHat,
    ShoppingCart,
    Refrigerator,
};

// ─── Assembled command list ───────────────────────────────────────────────────
export const commands: CommandDefinition[] = commandsConfig.commands.map((cfg) => {
    const Icon = iconMap[cfg.icon];
    return {
        prefix: cfg.prefix,
        label: cfg.label,
        description: cfg.description,
        paramHint: cfg.paramHint ?? undefined,
        hidden: (cfg as { hidden?: boolean }).hidden ?? false,
        icon: Icon ? <Icon className="w-4 h-4" /> : null,
        buildPrompt: ({ args }: CommandContext) =>
            cfg.prompt.replace("{{args}}", args || cfg.defaultArgs),
    };
});

export function resolveCommand(input: string): { command: CommandDefinition; args: string } | null {
    for (const cmd of commands) {
        if (input === cmd.prefix || input.startsWith(cmd.prefix + " ")) {
            return { command: cmd, args: input.slice(cmd.prefix.length).trim() };
        }
    }
    return null;
}

export type { CommandDefinition, CommandContext };
