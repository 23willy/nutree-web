import { useUserStore } from "@/user/stores/UserStore";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { useMapStore } from "@/core/maps/stores/MapStore";
import { useOnboardingStore, type OnboardingData } from "@/user/stores/OnboardingStore";
import { useSettingsStore } from "@/core/settings/stores/SettingsStore";

type CommitResult = { ok: true } | { ok: false; error: string };

function validate(snapshot: OnboardingData): CommitResult {
    const { selectedCity, apiKey, llmProvider } = snapshot;

    if (!selectedCity) return { ok: false, error: "No city selected." };

    if (apiKey && !llmProvider) return { ok: false, error: "API key provided but no provider selected." };

    if (llmProvider && !apiKey) return { ok: false, error: "Provider selected but no API key provided." };

    if (apiKey && llmProvider) {
        if (!useSettingsStore.getState().allowLocalStorage) {
            return { ok: false, error: "Could not save API key — storage permission was denied." };
        }
    }

    return { ok: true };
}

export function commitOnboarding(snapshot: OnboardingData): CommitResult {
    const { selectedCity, userLocation, radius, preferredSupermarketChains, apiKey, llmProvider, ...profile } = snapshot;

    const validation = validate(snapshot);
    if (!validation.ok) return validation;

    // All validations passed — writes below are not expected to throw
    useUserStore.getState().setProfile(profile);

    if (apiKey && llmProvider) {
        useAPIKeyStore.getState().setAPIKey(llmProvider, apiKey);
    }

    const map = useMapStore.getState();
    map.setPreferredCity(selectedCity);
    map.setPreferredRadius(radius);
    map.setPreferredSupermarketChains(preferredSupermarketChains);
    map.setUserLocation(userLocation ?? selectedCity?.center ?? null);

    useUserStore.getState().setOnboardingComplete(true);
    useOnboardingStore.getState().reset();

    return { ok: true };
}
