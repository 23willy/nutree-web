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
    hidden?: boolean;
    buildPrompt: (ctx: CommandContext) => string;
}
