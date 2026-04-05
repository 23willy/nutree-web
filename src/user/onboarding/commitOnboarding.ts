import { useUserStore } from "@/user/stores/UserStore";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { useMapStore } from "@/core/maps/stores/MapStore";
import { useOnboardingStore, type OnboardingData } from "@/user/stores/OnboardingStore";

type CommitResult = { ok: true } | { ok: false; error: string };

export function commitOnboarding(snapshot: OnboardingData): CommitResult {
    try {
        const { selectedCity, userLocation, radius, preferredSupermarketChains, apiKey, llmProvider, ...profile } = snapshot;

        useUserStore.getState().setProfile(profile);

        if (apiKey && llmProvider) {
            const saved = useAPIKeyStore.getState().setAPIKey(llmProvider, apiKey);
            if (!saved) {
                return { ok: false, error: "Could not save API key — storage permission was denied." };
            }
        }

        const map = useMapStore.getState();
        map.setPreferredCity(selectedCity);
        map.setPreferredRadius(radius);
        map.setPreferredSupermarketChains(preferredSupermarketChains);
        map.setUserLocation(userLocation ?? selectedCity?.center ?? null);

        useUserStore.getState().setOnboardingComplete(true);
        useOnboardingStore.getState().reset();

        return { ok: true };
    } catch (error) {
        console.error("[commitOnboarding] Failed to commit onboarding state:", error);
        return { ok: false, error: "Something went wrong saving your settings. Please try again." };
    }
}
