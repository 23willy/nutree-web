// React Bits - https://reactbits.dev by David Haz
import React, { useState, Children } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/fluid-button";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { typeClass } from "@/lib/type-scale";
import { fontWeights } from "@/lib/font-weight";
import { spring } from "@/lib/springs";

interface StepperProps {
    children: React.ReactNode;
    initialStep?: number;
    onStepChange?: (step: number) => void;
    onFinalStepCompleted?: () => void;
    onBeforeNext?: (goNext: () => void) => void | Promise<void>;
    stepCircleContainerClassName?: string;
    stepContainerClassName?: string;
    contentClassName?: string;
    footerClassName?: string;
    backButtonProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
    nextButtonProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
    backButtonText?: string;
    nextButtonText?: string;
    completeButtonText?: string;
    disableStepIndicators?: boolean;
    hideStepCount?: boolean;
    renderStepIndicator?: (props: {
        step: number;
        currentStep: number;
        onStepClick: (step: number) => void;
    }) => React.ReactNode;
}

export interface StepProps {
    children: React.ReactNode;
    title?: string;
}

interface StepIndicatorProps {
    step: number;
    currentStep: number;
    onClickStep: (step: number) => void;
    disableStepIndicators: boolean;
    highestReachedStep: number;
    label: string;
}

export default function Stepper({
    children,
    initialStep = 1,
    onStepChange = () => {},
    onFinalStepCompleted = () => {},
    onBeforeNext,
    stepCircleContainerClassName = '',
    stepContainerClassName = '',
    contentClassName = '',
    footerClassName = '',
    backButtonProps = {},
    nextButtonProps = {},
    completeButtonText,
    backButtonText,
    nextButtonText,
    disableStepIndicators = false,
    hideStepCount = false,
    renderStepIndicator,
}: StepperProps) {
    const { translations, t } = useTranslation("common");
    const st = translations.stepper;

    const [currentStep, setCurrentStep] = useState(initialStep);
    const [direction, setDirection] = useState(0);
    const [highestReachedStep, setHighestReachedStep] = useState(initialStep);
    const stepsArray = Children.toArray(children);
    const totalSteps = stepsArray.length;
    const isCompleted = currentStep > totalSteps;
    const isLastStep = currentStep === totalSteps;

    const backLabel = backButtonText ?? st?.back ?? 'Back';
    const nextLabel = nextButtonText ?? st?.continue ?? 'Continue';
    const completeLabel = completeButtonText ?? st?.complete ?? 'Complete';
    const stepOfLabel = t('stepper.stepOf', { current: currentStep, total: totalSteps });

    const titleOf = (step: number) => (stepsArray[step - 1] as React.ReactElement<StepProps> | undefined)?.props?.title;
    const stepTitle = titleOf(currentStep);

    const updateStep = (newStep: number, advanceHighest = true) => {
        setCurrentStep(newStep);
        if (advanceHighest) setHighestReachedStep(prev => Math.max(prev, newStep));
        if (newStep > totalSteps) {
            onFinalStepCompleted();
        } else {
            onStepChange(newStep);
        }
    };

    const handleBack = () => {
        if (currentStep > 1) { setDirection(-1); updateStep(currentStep - 1); }
    };

    const handleNext = () => {
        if (onBeforeNext) {
            onBeforeNext(() => { setDirection(1); updateStep(currentStep + 1); });
            return;
        }
        if (!isLastStep) { setDirection(1); updateStep(currentStep + 1); }
    };

    const handleComplete = () => {
        if (onBeforeNext) {
            onBeforeNext(onFinalStepCompleted);
            return;
        }
        onFinalStepCompleted();
    };

    return (
        <div className="relative flex h-full flex-col items-center justify-center px-4 py-[max(1rem,4dvh)]">
            <div className={`flex h-full max-h-[45rem] w-full max-w-md flex-col rounded-2xl border border-border bg-card text-card-foreground shadow-sm ${stepCircleContainerClassName}`}>

                {/* Step indicators */}
                <div className={`flex w-full shrink-0 items-center px-8 pt-8 pb-6 ${stepContainerClassName}`}>
                    {stepsArray.map((_, index) => {
                        const stepNumber = index + 1;
                        const isNotLastStep = index < totalSteps - 1;
                        return (
                            <React.Fragment key={stepNumber}>
                                {renderStepIndicator ? (
                                    renderStepIndicator({
                                        step: stepNumber,
                                        currentStep,
                                        onStepClick: (clicked) => {
                                            setDirection(clicked > currentStep ? 1 : -1);
                                            updateStep(clicked);
                                        },
                                    })
                                ) : (
                                    <StepIndicator
                                        step={stepNumber}
                                        disableStepIndicators={disableStepIndicators}
                                        currentStep={currentStep}
                                        highestReachedStep={highestReachedStep}
                                        label={[t('stepper.stepOf', { current: stepNumber, total: totalSteps }), titleOf(stepNumber)].filter(Boolean).join(": ")}
                                        onClickStep={(clicked) => {
                                            if (clicked <= highestReachedStep) {
                                                // Going to a previously reached step — navigate directly
                                                setDirection(clicked > currentStep ? 1 : -1);
                                                updateStep(clicked, false);
                                            } else {
                                                // Going to the next unvisited step — validate first
                                                if (onBeforeNext) {
                                                    onBeforeNext(() => { setDirection(1); updateStep(clicked); });
                                                } else {
                                                    setDirection(1);
                                                    updateStep(clicked);
                                                }
                                            }
                                        }}
                                    />
                                )}
                                {isNotLastStep && <StepConnector isComplete={currentStep > stepNumber} />}
                            </React.Fragment>
                        );
                    })}
                </div>

                {/* Divider → step strip → divider */}
                <div className="border-t border-border" />
                <p data-step-strip="" className={`${typeClass("caption")} shrink-0 px-8 py-3 text-center text-muted-foreground`}>
                    {!hideStepCount && stepOfLabel}
                    {stepTitle && (
                        <>
                            {!hideStepCount && <span aria-hidden="true"> · </span>}
                            <span className="text-brand" style={{ fontVariationSettings: fontWeights.semibold }}>{stepTitle}</span>
                        </>
                    )}
                </p>
                <div className="border-t border-border" />

                {/* Step content — ff scroll area filling the space between header and buttons; starts at the same spot on every step, scrolls when long */}
                <ScrollArea className={`min-h-0 flex-1 ${contentClassName}`} viewportClassName="scroll-fade overflow-x-hidden [&>div]:block!">
                    <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                        {!isCompleted && (
                            <motion.div
                                key={currentStep}
                                custom={direction}
                                variants={stepVariants}
                                initial="enter"
                                animate="center"
                                exit="exit"
                            >
                                {stepsArray[currentStep - 1]}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </ScrollArea>

                {/* Footer */}
                {!isCompleted && (
                    <div className={`shrink-0 border-t border-border px-8 py-5 ${footerClassName}`}>
                        <div className="flex gap-2">
                            <Button
                                variant="ghost"
                                onClick={handleBack}
                                disabled={currentStep === 1}
                                className="basis-1/3"
                                {...backButtonProps}
                            >
                                {backLabel}
                            </Button>
                            <Button
                                variant="tertiary"
                                onClick={isLastStep ? handleComplete : handleNext}
                                className="flex-1"
                                {...nextButtonProps}
                            >
                                {isLastStep ? completeLabel : nextLabel}
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// forward comes in from the right and leaves to the left; ff slow spring for a stepped flow, its quicker tween to leave
const stepVariants = {
    enter: (dir: number) => ({ x: dir >= 0 ? '100%' : '-100%', opacity: 0 }),
    center: { x: '0%', opacity: 1, transition: spring.slow },
    exit: (dir: number) => ({ x: dir >= 0 ? '-60%' : '60%', opacity: 0, transition: spring.slow.exit }),
};

export function Step({ children }: StepProps) {
    return <div className="px-8 py-6">{children}</div>;
}

// one step dot in solid brand green once reached: check when done, white dot when current, number when ahead; a real button for steps you can jump to.
function StepIndicator({ step, currentStep, onClickStep, disableStepIndicators, highestReachedStep, label }: StepIndicatorProps) {
    const status = currentStep === step ? 'active' : currentStep < step ? 'inactive' : 'complete';
    const isReachable = step <= highestReachedStep + 1;
    const isClickable = step !== currentStep && !disableStepIndicators && isReachable;

    return (
        <button
            type="button"
            onClick={() => onClickStep(step)}
            disabled={!isClickable}
            aria-label={label}
            aria-current={status === 'active' ? 'step' : undefined}
            className="group relative rounded-full outline-none focus-visible:ring-2 focus-visible:ring-focus-ring enabled:cursor-pointer disabled:cursor-default"
        >
            <motion.div
                animate={{ scale: status === 'active' ? 1.1 : 1 }}
                transition={spring.moderate}
                className={`flex h-8 w-8 items-center justify-center rounded-full font-semibold transition-[scale] duration-80 group-enabled:group-hover:scale-[1.04] ${status === 'inactive' ? 'bg-muted' : 'bg-brand'}`}
            >
                {status === 'complete' ? (
                    <CheckIcon className="h-4 w-4 text-background" />
                ) : status === 'active' ? (
                    <div className="h-3 w-3 rounded-full bg-background" />
                ) : (
                    <span className="text-sm text-muted-foreground">{step}</span>
                )}
            </motion.div>
        </button>
    );
}

function StepConnector({ isComplete }: { isComplete: boolean }) {
    return (
        <div className="relative mx-2 h-px flex-1 overflow-hidden rounded bg-border">
            <motion.div
                className="absolute inset-0 origin-left bg-brand"
                animate={{ scaleX: isComplete ? 1 : 0 }}
                initial={false}
                transition={isComplete ? spring.moderate : spring.moderate.exit}
            />
        </div>
    );
}

function CheckIcon(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg {...props} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <motion.path
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ type: 'tween', ease: 'easeOut', duration: spring.moderate.duration, delay: spring.fast.duration }}
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
            />
        </svg>
    );
}