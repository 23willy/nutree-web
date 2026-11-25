import {GEMINI_MODELS} from "@/core/llm/providers/gemini";
import {useAPIKeyStore} from "@/core/llm/stores/APIKeyStore";
import {buildSystemPrompt} from "@/core/chat/utils/buildSystemPrompt";
import {useUserStore} from "@/user/stores/UserStore";
import {runTurn} from "@/core/chat/actions/runTurn";
import {Locale} from "@/locales/registry";

export function pickModel(modelId: string | null) {
    const chosen = GEMINI_MODELS.find((model) => model.id === modelId);

    if (chosen) {
        return chosen;
    }
    return GEMINI_MODELS.find((model) => model.recommended) ?? GEMINI_MODELS[0];

}

export async function sendMessage(input: string, modelId: string | null, locale: Locale): Promise<boolean> {
    const text = input.trim();
    const apiKey = useAPIKeyStore.getState().getAPIKey("googleGemini");

    if (text === "" || !apiKey) {
        return false;
    }

    await runTurn({
        input: text,
        apiKey,
        model: pickModel(modelId),
        systemPrompt: buildSystemPrompt(useUserStore.getState(), locale)
    });

    return true;
}