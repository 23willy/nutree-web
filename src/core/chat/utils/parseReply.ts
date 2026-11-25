import {z} from "zod";
import {fixJson} from "@/core/chat/utils/fixJson";
import {ChatErrorCode, ChatMessage} from "@/core/chat/stores/ChatStore";
import {REPLY_PARTS, replySchema} from "@/core/chat/chat.schema";
import {ApiError} from "@google/genai";

const partialReplySchema = z.object({
    text: z.string().catch(""),
    recipe: z.unknown(),
    suggestions: z.unknown()
});

function parseJson(raw: string): unknown {
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

// reads the partial reply while reply is still streaming
export function readPartialReply(raw: string): Pick<ChatMessage, "text" | "building"> {
    const result = partialReplySchema.safeParse(parseJson(fixJson(raw)));

    if (!result.success) {
        return { text: "", building: [] };
    }

    const data = result.data;

    return {
        text: data.text,
        building: REPLY_PARTS.filter((part) => data[part] !== undefined)
    };
}

export function readFinalReply(raw: string): Partial<ChatMessage> {
    const result = replySchema.safeParse(parseJson(raw)); // why here no fix json?

    if (!result.success) {
        return {
            text: raw,
            building: []
        };
    }

    return {
        text: result.data.text,
        reply: result.data,
        building: []
    };
}

export function geminiErrorCode(error: unknown): ChatErrorCode {
    if (!(error instanceof ApiError)) {
        return "other";
    }
    if (error.status === 429) {
        return "limit";
    }
    if (error.status === 401 || error.status === 403 || error.message.includes("API key")) {
        return "badKey";
    }
    return "other";
}

