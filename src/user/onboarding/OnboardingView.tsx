import {useEffect, useRef, useState} from "react";
import {motion, AnimatePresence} from "motion/react";

import Stepper, {Step} from "@/components/ui/Stepper";
import Step1About from "@/user/onboarding/Step1About";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useUserStore} from "@/user/stores/UserStore";
import Step2Body from "@/user/onboarding/Step2Body";
import Step3Goals from "@/user/onboarding/Step3Goals";
import Step4City from "@/user/onboarding/Step4City";
import Step5LLM from "@/user/onboarding/Step5LLM";
import {useTranslation} from "@/settings/hooks/useTranslation";
import {useAPIKeyStore} from "@/core/llm/stores/APIKeyStore";
import {useMapStore} from "@/core/maps/stores/MapStore";
import {useNotification} from "@/hooks/useNotification";
import GradientText from "@/components/ui/GradientText";

export default function OnboardingView() {
    const { translations } = useTranslation("onboarding");
    const steps = translations.onboarding?.steps;

    const validateRef = useRef<(() => Promise<boolean>) | null>(null);
    const [completing, setCompleting] = useState(false);
    const { requireLocalStorageNotification } = useNotification();

    const handleBeforeNext = async (goNext: () => void) => {
        if (!validateRef.current) { goNext(); return }
        const valid = await validateRef.current()
        if (valid) goNext()
    }

    const handleComplete = () => {
        if (!requireLocalStorageNotification()) return;

        const { selectedCity, userLocation, radius, preferredSupermarketChains, apiKey, llmProvider, set, reset, ...profile } =
            useOnboardingStore.getState()
        useUserStore.getState().setProfile(profile)
        if (apiKey && llmProvider) {
            useAPIKeyStore.getState().setAPIKey(llmProvider, apiKey)
        }
        const map = useMapStore.getState()
        map.setPreferredCity(selectedCity)
        map.setPreferredRadius(radius)
        map.setPreferredSupermarketChains(preferredSupermarketChains)
        map.setUserLocation(userLocation ?? selectedCity?.center ?? null)
        useUserStore.getState().setOnboardingComplete(true)
        reset()

        setCompleting(true)
        setTimeout(() => { window.location.href = "/dashboard" }, 2200)
    }

    return (
        <div className="relative w-full h-full">
            <AnimatePresence>
                {completing && (
                    <motion.div
                        key="loading"
                        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black gap-6"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.4 }}
                    >
                        <motion.div
                            className="w-12 h-12 rounded-full border-2 border-transparent border-t-[#16DB65]"
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
                        />
                        <GradientText className="text-3xl font-semibold">
                            All set!
                        </GradientText>
                    </motion.div>
                )}
            </AnimatePresence>

            {!completing && (
                <Stepper
                    initialStep={1}
                    onBeforeNext={handleBeforeNext}
                    onFinalStepCompleted={handleComplete}
                    backButtonText="Go Back"
                    nextButtonText="Next Step"
                >
                    <Step title={steps?.["1"]}>
                        <Step1About validateRef={validateRef}></Step1About>
                    </Step>
                    <Step title={steps?.["2"]}>
                        <Step2Body validateRef={validateRef}></Step2Body>
                    </Step>
                    <Step title={steps?.["3"]}>
                        <Step3Goals validateRef={validateRef}></Step3Goals>
                    </Step>
                    <Step title={steps?.["4"]}>
                        <Step4City validateRef={validateRef}></Step4City>
                    </Step>
                    <Step title={steps?.["5"]}>
                        <Step5LLM validateRef={validateRef}></Step5LLM>
                    </Step>
                </Stepper>
            )}
        </div>
    )
}