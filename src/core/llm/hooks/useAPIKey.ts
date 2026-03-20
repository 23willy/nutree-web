"use client";

import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { validateApiKey } from "@/core/llm/utils/validateApiKey";

export const useAPIKey = () => {
    const {
        apiKeys,
        setAPIKey,
        getAPIKey,
        removeAPIKey,
        clearAllAPIKeys
    } = useAPIKeyStore();

    const validateAPIKey = async (apiKey: string): Promise<boolean> => {
        return await validateApiKey(apiKey);
    }

    return {
        apiKeys,
        setAPIKey,
        getAPIKey,
        removeAPIKey,
        clearAllAPIKeys,
        validateAPIKey
    }
}

