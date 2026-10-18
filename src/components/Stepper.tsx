import React, { useState, Children, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useAnimationFrame, useTransform, MotionValue } from 'motion/react';
const BREATH_COLORS = ['#16DB65', '#16DB65', '#15c780'];
import GradientText from "@/components/effects/GradientText";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTranslation } from "@/core/settings/hooks/useTranslation";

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
    bgColor: MotionValue<string>;
}

interface StepConnectorProps {
    isComplete: boolean;
    bgColor: MotionValue<string>;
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

    const currentStepEl = stepsArray[currentStep - 1] as React.ReactElement<StepProps>;
    const stepTitle = currentStepEl?.props?.title;

    // --- Shared breath animation (never resets on step change) ---
    const breathRaw = useMotionValue(0.5);
    const elapsedRef = useRef(0);
    const lastTimeRef = useRef<number | null>(null);
    const BREATH_DURATION = 7000; // ms per full cycle — matches GradientText default animationSpeed

    useAnimationFrame((time) => {
        if (lastTimeRef.current === null) { lastTimeRef.current = time; return; }
        const delta = time - lastTimeRef.current;
        lastTimeRef.current = time;
        elapsedRef.current += delta;
        const t = (elapsedRef.current % BREATH_DURATION) / BREATH_DURATION;
        // smooth sine wave → 0 to 1 and back
        breathRaw.set((Math.sin(t * 2 * Math.PI) + 1) / 2);
    });

    const stops = BREATH_COLORS.map((_, i) => i / (BREATH_COLORS.length - 1));
    const bgColor = useTransform(breathRaw, stops, BREATH_COLORS);
    // ---------------------------------------------------------------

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
        <div className="min-h-screen flex flex-col items-center bg-background px-4 pt-16 sm:pt-20 pb-6">
            <div className={`w-full max-w-md rounded-2xl border border-border bg-card text-card-foreground shadow-sm ${stepCircleContainerClassName}`}>

                {/* Step indicators */}
                <div className={`flex w-full items-center px-8 pt-8 pb-6 ${stepContainerClassName}`}>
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
                                        bgColor={bgColor}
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
                                {isNotLastStep && (
                                    <StepConnector
                                        isComplete={currentStep > stepNumber}
                                        bgColor={bgColor}
                                    />
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>

                {/* Divider → headline → divider */}
                <div className="border-t border-border" />
                <div className="px-8 py-3">
                    <GradientText>
                        <p className="text-xs font-medium text-muted-foreground tracking-wide">
                            {stepOfLabel}
                            {stepTitle && <span className="text-foreground/50"> · {stepTitle}</span>}
                        </p>
                    </GradientText>
                </div>
                <div className="border-t border-border" />

                {/* Step content — ff scroll area; the height comes from contentClassName */}
                <ScrollArea className={contentClassName} viewportClassName="scroll-fade overflow-x-hidden [&>div]:block!">
                    <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                        {!isCompleted && (
                            <motion.div
                                key={currentStep}
                                custom={direction}
                                variants={stepVariants}
                                initial="enter"
                                animate="center"
                                exit="exit"
                                transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                            >
                                {stepsArray[currentStep - 1]}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </ScrollArea>

                {/* Footer */}
                {!isCompleted && (
                    <div className={`px-8 pb-8 ${footerClassName}`}>
                        <div className={`mt-8 flex ${currentStep !== 1 ? 'justify-between' : 'justify-end'}`}>
                            {currentStep !== 1 && (
                                <button
                                    onClick={handleBack}
                                    className="rounded px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                                    {...backButtonProps}
                                >
                                    {backLabel}
                                </button>
                            )}
                            <button
                                onClick={isLastStep ? handleComplete : handleNext}
                                className="flex items-center justify-center rounded-full bg-primary px-5 py-1.5 text-sm font-medium tracking-tight text-primary-foreground transition-opacity hover:opacity-90 active:opacity-75"
                                {...nextButtonProps}
                            >
                                {isLastStep ? completeLabel : nextLabel}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

const stepVariants = {
    enter: (dir: number) => ({ x: dir >= 0 ? '-100%' : '100%', opacity: 0 }),
    center: { x: '0%', opacity: 1 },
    exit: (dir: number) => ({ x: dir >= 0 ? '60%' : '-60%', opacity: 0 }),
};

export function Step({ children }: StepProps) {
    return <div className="px-8 pt-6 pb-4">{children}</div>;
}

function StepIndicator({ step, currentStep, onClickStep, disableStepIndicators, highestReachedStep, bgColor }: StepIndicatorProps) {
    const status = currentStep === step ? 'active' : currentStep < step ? 'inactive' : 'complete';
    const isReachable = step <= highestReachedStep + 1;
    const isClickable = step !== currentStep && !disableStepIndicators && isReachable;

    return (
        <motion.div
            onClick={() => { if (isClickable) onClickStep(step); }}
            className={`relative outline-none ${isClickable ? 'cursor-pointer' : 'cursor-default'}`}
        >
            <motion.div
                animate={{ scale: status === 'active' ? 1.1 : 1 }}
                transition={{ duration: 0.3 }}
                className="flex h-8 w-8 items-center justify-center rounded-full font-semibold"
                style={status !== 'inactive' ? { backgroundColor: bgColor } : { backgroundColor: 'var(--muted)' }}
            >
                {status === 'complete' ? (
                    <CheckIcon className="h-4 w-4 text-white" />
                ) : status === 'active' ? (
                    <div className="h-3 w-3 rounded-full bg-white" />
                ) : (
                    <span className="text-sm" style={{ color: 'var(--muted-foreground)' }}>{step}</span>
                )}
            </motion.div>
        </motion.div>
    );
}

function StepConnector({ isComplete, bgColor }: StepConnectorProps) {
    return (
        <div className="relative mx-2 h-px flex-1 overflow-hidden rounded" style={{ backgroundColor: 'var(--border)' }}>
            <motion.div
                className="absolute left-0 top-0 h-full"
                style={{ backgroundColor: bgColor }}
                animate={{ width: isComplete ? '100%' : '0%' }}
                initial={false}
                transition={{ duration: 0.4 }}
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
                transition={{ delay: 0.1, type: 'tween', ease: 'easeOut', duration: 0.3 }}
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
            />
        </svg>
    );
}