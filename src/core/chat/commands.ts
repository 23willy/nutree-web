export const COMMANDS = ["macros", "mealplan", "recipe", "leftovers"] as const;

export type CommandName = (typeof COMMANDS)[number];

export type CommandCall = {
    name: CommandName;
    input: string;
};

function findCommand(name: string): CommandName | null {
    return COMMANDS.find((command) => command === name.toLowerCase()) ?? null;
}

export function matchCommands(draft: string): CommandName[] {
    if (!draft.startsWith("/") || draft.includes(" ")) {
        return [];
    }

    const query = draft.slice(1).toLowerCase();
    return COMMANDS.filter((command) => command.startsWith(query));
}

export function readCommand(text: string): CommandCall | null {
    if (!text.startsWith("/")) {
        return null;
    }

    const space = text.indexOf(" ");
    const name = findCommand(space === -1 ? text.slice(1) : text.slice(1, space));

    if (!name) {
        return null;
    }
    return {
        name, input: space === -1 ? "": text.slice(space + 1).trim()
    }
}
