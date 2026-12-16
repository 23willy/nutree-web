import {useAPIKeyStore} from "@/features/llm/stores/APIKeyStore";
import {buildSystemPrompt} from "@/features/chat/utils/buildSystemPrompt";
import {useUserStore} from "@/features/user/stores/UserStore";
import {useSettingsStore} from "@/features/settings/stores/SettingsStore";
import {runTurn} from "@/features/chat/actions/runTurn";
import {Locale} from "@/locales/registry";
import {ProviderConfig, PROVIDERS} from "@/features/llm/llmClient";
import {LLMProvider} from "@/features/llm/types/providers";

export type APIKeys = Partial<Record<LLMProvider, string>>;

export function connectedProviders(apiKeys: APIKeys): ProviderConfig[] {
    return PROVIDERS.filter((provider) => apiKeys[provider.id]);
}

// returns the chosen model, else the first recommended one, or null without any key
export function pickModel(modelId: string | null, apiKeys: APIKeys) {
    const connected = connectedProviders(apiKeys);
    if (connected.length === 0) {
        return null;
    }

    for (const provider of connected) {
        const model = provider.models.find((model) => model.id === modelId);
        if (model) {
            return { provider, model };
        }
    }

    const provider = connected[0];
    const model = provider.models.find((model) => model.recommended) ?? provider.models[0];

    return {
        provider,
        model
    }

}

export async function sendMessage(input: string, modelId: string | null, locale: Locale): Promise<boolean> {
    const text = input.trim();
    const choice = pickModel(modelId, useAPIKeyStore.getState().apiKeys);
    if (!choice) {
        return false;
    }

    const { provider, model } = choice;
    const apiKey = useAPIKeyStore.getState().getAPIKey(provider.id);

    if (text === "" || !apiKey) {
        return false;
    }

    await runTurn({
        input: text,
        provider,
        apiKey,
        model,
        locale,
        systemPrompt: buildSystemPrompt(useUserStore.getState(), locale, useSettingsStore.getState().allowPersonalizedAnswers)
    });

    return true;
}