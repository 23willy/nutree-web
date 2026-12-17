import {z} from "zod";
import {fixJson} from "@/features/chat/utils/fixJson";
import {ChatErrorCode, ChatMessage} from "@/features/chat/stores/ChatStore";
import {ChatIngredient, recipeSchema, REPLY_PARTS, suggestionSchema, UNITS} from "@/features/chat/chat.schemas";
import {FinishReason} from "@/features/llm/llmClient";

const partialReplySchema = z.object({
    text: z.string().catch(""),
    recipe: z.unknown().optional(),
    suggestions: z.unknown().optional()
});

const unitSchema = z.enum(UNITS);

const looseIngredientSchema = z.object({
    name: z.string(),
    amount: z.number().nullable().catch(null),
    unit: z.string().catch(""),
    extra: z.string().optional().catch(undefined)
});

type LooseIngredient = z.infer<typeof looseIngredientSchema>;

// keeps an ingredient with an unknown unit by moving its amount and unit into the note
function toIngredient(ingredient: LooseIngredient): ChatIngredient {
    const unit = unitSchema.safeParse(ingredient.unit);
    if (unit.success) {
        return { name: ingredient.name, amount: ingredient.amount, unit: unit.data, extra: ingredient.extra };
    }

    let note = ingredient.unit;
    if (ingredient.amount !== null) {
        note = ingredient.amount + " " + note;
    }
    if (ingredient.extra) {
        note = note + ", " + ingredient.extra;
    }
    return { name: ingredient.name, amount: null, unit: "piece", extra: note.trim() };
}

const looseIngredientsSchema = z.array(looseIngredientSchema.transform(toIngredient));

const looseRecipeSchema = recipeSchema.extend({
    ingredients: looseIngredientsSchema.min(1),
    steps: recipeSchema.shape.steps.catch(undefined),
    minutes: recipeSchema.shape.minutes.catch(undefined),
    nutrition: recipeSchema.shape.nutrition.catch(undefined)
});

const looseReplySchema = z.object({
    text: z.string().catch(""),
    recipe: looseRecipeSchema.optional().catch(undefined),
    suggestions: z.array(suggestionSchema.extend({ missing: looseIngredientsSchema })).optional().catch(undefined)
});

function parseJson(raw: string): unknown {
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function withoutFences(raw: string): string {
    return raw.trim().replace(/^```(json)?/, "").replace(/```$/, "").trim();
}

const PIECE_UNIT = /(\d)\s+pieces?\s+(?!of\b)/gi;

function withoutPieceUnit(text: string): string {
    return text.replace(PIECE_UNIT, "$1 ");
}

const LOOP = /([\p{L}\p{N}][\s\S]{0,3})\1{20,}/u;
const SAME_SIGN_LOOP = /([\s\S])\1{59,}/;

export function hasLoop(text: string): boolean {
    return LOOP.test(text) || SAME_SIGN_LOOP.test(text);
}

// reads the partial reply while reply is still streaming
export function readPartialReply(raw: string): Pick<ChatMessage, "text" | "building"> {
    const result = partialReplySchema.safeParse(parseJson(fixJson(withoutFences(raw))));

    if (!result.success) {
        return { text: "", building: [] };
    }

    const data = result.data;

    return {
        text: withoutPieceUnit(data.text),
        building: REPLY_PARTS.filter((part) => data[part] !== undefined)
    };
}

// reads the final reply part by part, so a broken recipe or suggestion never drops the text
export function readFinalReply(raw: string): Partial<ChatMessage> {
    const json = withoutFences(raw);

    if (!json.startsWith("{")) {
        return { text: withoutPieceUnit(json), building: [] };
    }

    const result = looseReplySchema.safeParse(parseJson(fixJson(json)));

    if (!result.success) {
        return { text: "", building: [] };
    }

    return {
        text: withoutPieceUnit(result.data.text),
        reply: result.data,
        building: []
    };
}

export function replyError(finishReason: FinishReason, reply: Partial<ChatMessage>): ChatErrorCode | null {
    if (finishReason === "blocked") {
        return "blocked";
    }
    if (finishReason === "tooLong") {
        return "tooLong";
    }
    if (finishReason === "failed") {
        return "other";
    }
    if (reply.text === "" && !reply.reply) {
        return "empty";
    }
    return null;
}
