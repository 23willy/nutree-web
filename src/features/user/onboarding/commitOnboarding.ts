import { useUserStore } from "@/features/user/stores/UserStore";
import { useAPIKeyStore } from "@/features/llm/stores/APIKeyStore";
import { useMapStore } from "@/features/map/stores/MapStore";
import { useOnboardingStore, type OnboardingData } from "@/features/user/stores/OnboardingStore";
import { useSettingsStore } from "@/features/settings/stores/SettingsStore";
import { DEFAULT_CITY } from "@/features/map/types/city";

type CommitResult = { ok: true } | { ok: false; error: string };

function validate(snapshot: OnboardingData): CommitResult {
    const { selectedCity, apiKey, llmProvider } = snapshot;

    if (!selectedCity) return { ok: false, error: "No city selected." };

    if (apiKey && !llmProvider) return { ok: false, error: "API key provided but no provider selected." };

    if (llmProvider && !apiKey) return { ok: false, error: "Provider selected but no API key provided." };

    return { ok: true };
}

export function commitOnboarding(snapshot: OnboardingData): CommitResult {
    const { apiKey, llmProvider, allowServerSync } = snapshot;

    const validation = validate(snapshot);
    if (!validation.ok) {
        return validation;
    }

    const settings = useSettingsStore.getState();

    if (!settings.allowLocalStorage) {
        settings.setAllowLocalStorage(true);
        settings.setAllowServerSync(allowServerSync);
    }

    saveProfile(snapshot);

    if (apiKey && llmProvider) {
        useAPIKeyStore.getState().setAPIKey(llmProvider, apiKey);
    }

    useUserStore.getState().setOnboardingComplete(true);
    useOnboardingStore.getState().reset();

    return { ok: true };
}

// writes the profile fields of an onboarding snapshot to the user store and its city, radius, supermarkets and spot to the map store; shared by onboarding and the profile page so both save the same way.
export function saveProfile(snapshot: OnboardingData): void {
    const { selectedCity, userLocation, radius, preferredSupermarketChains, apiKey: _apiKey, llmProvider: _llmProvider, allowServerSync: _allowServerSync, ...profile } = snapshot;

    useUserStore.getState().setProfile(profile);

    const map = useMapStore.getState();
    map.setPreferredCity(selectedCity);
    map.setPreferredRadius(radius);
    map.setPreferredSupermarketChains(preferredSupermarketChains);
    map.setUserLocation(userLocation ?? selectedCity?.center ?? null);
}

// fills the onboarding store with the saved profile and map preferences, so the step forms open on the current values when reused for editing.
export function loadProfileDraft(): void {
    const { setProfile: _setProfile, resetProfile: _resetProfile, setOnboardingComplete: _setOnboardingComplete, ...profile } = useUserStore.getState();
    const map = useMapStore.getState();

    useOnboardingStore.getState().set({
        ...profile,
        selectedCity: map.preferredCity ?? DEFAULT_CITY,
        radius: map.preferredRadius,
        preferredSupermarketChains: map.preferredSupermarketChains,
        userLocation: map.userLocation,
    });
}
