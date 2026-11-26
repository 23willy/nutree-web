export type LLMChatMessage = {
    role: "user" | "assistant";
    content: string;
};

/** Error thrown by provider HTTP calls — carries the HTTP status so callers can classify (429, 401, …). */
export class LLMRequestError extends Error {
    status?: number;

    constructor(message: string, status?: number) {
        super(message);
        this.name = "LLMRequestError";
        this.status = status;
    }
}
