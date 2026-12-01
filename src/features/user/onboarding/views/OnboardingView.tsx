"use client";

import {useRef, useState} from "react";
import {motion, AnimatePresence} from "motion/react";

import Stepper, {Step} from "@/components/Stepper";
import Step1About from "@/features/user/onboarding/components/Step1About";
import {useOnboardingStore} from "@/features/user/stores/OnboardingStore";
import Step2Body from "@/features/user/onboarding/components/Step2Body";
import Step3Goals from "@/features/user/onboarding/components/Step3Goals";
import Step4City from "@/features/user/onboarding/components/Step4City";
import Step5LLM, {KeyStatus} from "@/features/user/onboarding/components/Step5LLM";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import {useNotification} from "@/hooks/useNotification";
import {commitOnboarding} from "@/features/user/onboarding/commitOnboarding";
import GradientText from "@/components/effects/GradientText";
import {useAccount} from "@/features/auth/hooks/useAccount";
import {nextPath} from "@/features/auth/auth.constants";
import {useSettingsStore} from "@/features/settings/stores/SettingsStore";
import StorageChoiceView from "@/features/user/onboarding/views/StorageChoiceView";
import {Header} from "@/components/nav/Header";

// light uses a pale green so the glow tints the paper instead of greying it; dark lets the brand mint glow
const GLOW_LIGHT = "radial-gradient(60% 55% at 50% 45%, color-mix(in oklab, var(--green-100) 55%, transparent), transparent 75%)";
const GLOW_DARK = "radial-gradient(60% 55% at 50% 45%, color-mix(in oklab, var(--brand) 14%, transparent), transparent 75%)";

interface Props {
    accountName: string
}

export default function OnboardingView({ accountName }: Props) {
    const { translations } = useTranslation("onboarding");
    const steps = translations.onboarding?.steps;
    const validateRef = useRef<(() => Promise<boolean>) | null>(null);
    const [completing, setCompleting] = useState(false);
    const { errorNotification } = useNotification();
    const allowLocalStorage = useSettingsStore((state) => state.allowLocalStorage);
    const [showStorageChoice, setShowStorageChoice] = useState(false);
    const [keyStatus, setKeyStatus] = useState<KeyStatus>("empty");

    const { updateName } = useAccount();

    const s5 = translations.onboarding?.step5LLM;
    const finalButtonText = showStorageChoice
        ? undefined
        : keyStatus === "checking"
            ? s5?.validatingButton
            : keyStatus === "unvalidated" || keyStatus === "invalid"
                ? s5?.validateButton
                : !allowLocalStorage
                    ? translations.onboarding?.nextStepButtonLabel
                    : s5?.continueButton;

    const handleBeforeNext = async (goNext: () => void) => {
        if (!validateRef.current) { goNext(); return }
        const valid = await validateRef.current()
        if (valid) { goNext(); return }
        requestAnimationFrame(() => {
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            document.querySelector('[data-slot="field-error"]')?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        });
    }

    const handleComplete = () => {

        if (!allowLocalStorage && !showStorageChoice) {
            setShowStorageChoice(true);
            return;
        }

        const { name } = useOnboardingStore.getState();

        const result = commitOnboarding(useOnboardingStore.getState());
        if (!result.ok) {
            errorNotification(result.error);
            return;
        }

        if (name && useSettingsStore.getState().allowServerSync) {
            updateName(name).catch((error) => console.warn("[Onboarding] Failed to save account name:", error));
        }

        setCompleting(true);
        setTimeout(() => { window.location.href = nextPath("/dashboard"); }, 2200);
    }

    return (
        <div className="relative flex h-dvh flex-col bg-background">
            <Header focus />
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
                            {translations.onboarding.completedLabel}
                        </GradientText>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="relative min-h-0 flex-1">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 dark:hidden" style={{ background: GLOW_LIGHT }} />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden dark:block" style={{ background: GLOW_DARK }} />
            {!completing && (
                <Stepper
                    initialStep={1}
                    onBeforeNext={handleBeforeNext}
                    onFinalStepCompleted={handleComplete}
                    nextButtonText={translations.onboarding?.nextStepButtonLabel}
                    completeButtonText={finalButtonText}
                    backButtonText={translations.onboarding?.previousStepButtonLabel}
                    backButtonProps={showStorageChoice ? { onClick: () => setShowStorageChoice(false) } : undefined}
                >
                    <Step title={steps?.["1"]}>
                        <Step1About validateRef={validateRef} accountName={accountName}></Step1About>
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
                    <Step title={showStorageChoice ? undefined : steps?.["5"]}>
                        {showStorageChoice
                        ? <StorageChoiceView></StorageChoiceView>
                            : <Step5LLM validateRef={validateRef} onStatusChange={setKeyStatus}></Step5LLM>
                        }
                    </Step>
                </Stepper>
            )}
            </div>
        </div>
    )
}