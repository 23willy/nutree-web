import {useRef} from "react";
import {useRouter} from "next/navigation";

import Stepper, {Step} from "@/components/ui/Stepper";
import Step1About from "@/user/onboarding/Step1About";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useUserStore} from "@/user/stores/UserStore";
import Step2Body from "@/user/onboarding/Step2Body";
import Step3Goals from "@/user/onboarding/Step3Goals";
import Step4City from "@/user/onboarding/Step4City";
import Step5LLM from "@/user/onboarding/Step5LLM";
import {useTranslation} from "@/settings/hooks/useTranslation";

export default function OnboardingView() {
    const router = useRouter();
    const { translations } = useTranslation("onboarding");
    const steps = translations.onboarding?.steps;

    const validateRef = useRef<(() => Promise<boolean>) | null>(null);

    const handleBeforeNext = async (goNext: () => void) => {
        if (!validateRef.current) { goNext(); return }
        const valid = await validateRef.current()
        if (valid) goNext()
    }

    const handleComplete = () => {
        const { city, radius, preferredSupermarketChains, apiKey, llmProvider, set, reset, ...profile } =
            useOnboardingStore.getState()
        useUserStore.getState().setProfile(profile)
        reset()
        router.push("/dashboard")
    }

    return (
        <div>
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
        </div>
    )
}