import {useRef} from "react";
import {useRouter} from "next/navigation";

import Stepper, {Step} from "@/components/ui/Stepper";
import Step1About from "@/user/onboarding/Step1About";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useUserStore} from "@/user/stores/UserStore";
import Step2Body from "@/user/onboarding/Step2Body";

export default function OnboardingView() {
    const router = useRouter();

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
                onFinalStepCompleted={() => console.log("Ready to go!")}
                backButtonText="Go Back"
                nextButtonText="Next Step"

            >
                <Step>
                    <Step1About validateRef={validateRef}></Step1About>
                </Step>
                <Step>
                    <Step2Body validateRef={validateRef}></Step2Body>
                </Step>
                <Step>
                    <h1>3. Your casdasds</h1>
                    <p>asdasd.</p>
                </Step>
                <Step>
                    <h1>4. Your city and supermarkets</h1>
                    <p>City selector + add favourite supermarkets + filters.</p>
                </Step>
                <Step>
                    <h1>5. Connect with your LLM</h1>
                    <p>Or choose a plan hehe.</p>
                </Step>
            </Stepper>
        </div>
    )
}