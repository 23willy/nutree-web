"use client";

import {addTransitionType, startTransition, useRef, useState, ViewTransition} from "react";
import {motion} from "motion/react";
import {unstable_rethrow} from "next/navigation";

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
import {useAccount} from "@/features/auth/hooks/useAccount";
import {nextPath} from "@/features/auth/auth.constants";
import {useSettingsStore} from "@/features/settings/stores/SettingsStore";
import StorageChoiceView from "@/features/user/onboarding/views/StorageChoiceView";
import {Header} from "@/components/nav/Header";
import {typeClass} from "@/lib/type-scale";
import {fontWeights} from "@/lib/font-weight";
import {spring} from "@/lib/springs";

// light uses a pale green so the glow tints the paper instead of greying it; dark lets the brand mint glow
const GLOW_LIGHT = "radial-gradient(60% 55% at 50% 45%, color-mix(in oklab, var(--green-100) 55%, transparent), transparent 75%)";
const GLOW_DARK = "radial-gradient(60% 55% at 50% 45%, color-mix(in oklab, var(--brand) 14%, transparent), transparent 75%)";
const HANDOFF_MS = 800;
const INFINITY_PATH = "M 12 12 C 14 8.5 19 8.5 19 12 C 19 15.5 14 15.5 12 12 C 10 8.5 5 8.5 5 12 C 5 15.5 10 15.5 12 12 Z";

interface Props {
    accountName: string
    completeOnboarding: (target: string) => Promise<void>
}

export default function OnboardingView({ accountName, completeOnboarding }: Props) {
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
    const finalButtonText = () => {
        if (showStorageChoice) {
            return undefined;
        }
        if (keyStatus === "checking") {
            return s5?.validatingButton;
        }
        if (keyStatus === "unvalidated" || keyStatus === "invalid") {
            return s5?.validateButton;
        }
        if (!allowLocalStorage) {
            return translations.onboarding?.nextStepButtonLabel;
        }
        return s5?.continueButton;
    }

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
            errorNotification(translations.onboarding?.commitErrors?.[result.error]);
            return;
        }

        if (name && useSettingsStore.getState().allowServerSync) {
            updateName(name).catch((error) => console.warn("[Onboarding] Failed to save account name:", error));
        }

        setCompleting(true);
        setTimeout(() => {
            startTransition(async () => {
                addTransitionType("onboarding-handoff");
                try {
                    await completeOnboarding(nextPath("/dashboard"));
                } catch (error) {
                    unstable_rethrow(error);
                    setCompleting(false);
                    errorNotification(translations.onboarding?.setupFailed);
                }
            });
        }, HANDOFF_MS);
    }

    return (
        <div className="relative flex h-dvh flex-col bg-background">
            <Header focus />
            <div className="relative min-h-0 flex-1">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 dark:hidden" style={{ background: GLOW_LIGHT }} />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden dark:block" style={{ background: GLOW_DARK }} />
                <Stepper
                    initialStep={1}
                    onBeforeNext={handleBeforeNext}
                    onFinalStepCompleted={handleComplete}
                    nextButtonText={translations.onboarding?.nextStepButtonLabel}
                    completeButtonText={finalButtonText()}
                    backButtonText={translations.onboarding?.previousStepButtonLabel}
                    backButtonProps={showStorageChoice ? { onClick: () => setShowStorageChoice(false) } : undefined}
                    hideStepCount={showStorageChoice}
                    contentClassName="[--background:var(--card)]"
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
                    <Step title={showStorageChoice ? translations.onboarding?.storageChoice?.stepTitle : steps?.["5"]}>
                        {showStorageChoice
                        ? <StorageChoiceView></StorageChoiceView>
                            : <Step5LLM validateRef={validateRef} onStatusChange={setKeyStatus}></Step5LLM>
                        }
                    </Step>
                </Stepper>

                {completing && (
                    <ViewTransition exit="onboarding-exit" default="none">
                        <motion.div
                            className="absolute inset-0 z-10 flex items-center justify-center bg-background"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={spring.slow}
                        >
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0 dark:hidden" style={{ background: GLOW_LIGHT }}></div>
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden dark:block" style={{ background: GLOW_DARK }}></div>
                            <motion.div
                                className="relative flex flex-col items-center gap-6 text-center"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ ...spring.slow, delay: 0.2 }}
                            >
                                <svg aria-hidden="true" className="size-9 text-muted-foreground" viewBox="0 0 24 24" fill="none">
                                    <motion.path
                                        d={INFINITY_PATH}
                                        stroke="currentColor"
                                        strokeWidth="1.125"
                                        strokeLinecap="round"
                                        pathLength="100"
                                        initial={{ strokeDashoffset: 0, strokeDasharray: "15 85" }}
                                        animate={{ strokeDashoffset: -100, strokeDasharray: ["15 85", "40 60", "15 85"] }}
                                        transition={{
                                            strokeDashoffset: { repeat: Infinity, duration: 1.5, ease: "easeInOut" },
                                            strokeDasharray: { repeat: Infinity, duration: 3, ease: "easeInOut" },
                                        }}
                                    ></motion.path>
                                </svg>
                                <ViewTransition name="desk-greeting" share="desk-greeting" default="none">
                                    <h2 role="status" className={typeClass("display") + " shimmer-text"} style={{ fontVariationSettings: fontWeights.semibold }}>
                                        {translations.onboarding?.completedHint}
                                    </h2>
                                </ViewTransition>
                            </motion.div>
                        </motion.div>
                    </ViewTransition>
                )}
            </div>
        </div>
    )
}