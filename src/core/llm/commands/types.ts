import type { ReactNode } from "react";
import type { UserProfile } from "@/user/stores/UserStore";

export interface CommandContext {
    args: string;
    profile: UserProfile;
}

export interface CommandDefinition {
    prefix: string;
    label: string;
    description: string;
    icon: ReactNode;
    paramHint?: string;
    buildPrompt: (ctx: CommandContext) => string;
}
