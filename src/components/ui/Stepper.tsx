import React, {useState, Children, useRef, useLayoutEffect, useEffect} from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface StepperProps {
    children: React.ReactNode;
    initialStep?: number;
    onStepChange?: (step: number) => void;
    onFinalStepCompleted?: () => void;
    onBeforeNext?: (goNext: () => void) => void | Promise<void>
    stepCircleContainerClassName?: string;
    stepContainerClassName?: string;
    contentClassName?: string;
    footerClassName?: string;
    backButtonProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
    nextButtonProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
    backButtonText?: string;
    nextButtonText?: string;
    disableStepIndicators?: boolean;
    renderStepIndicator?: (props: {
        step: number;
        currentStep: number;
        onStepClick: (step: number) => void;
    }) => React.ReactNode;
}

interface StepProps {
    children: React.ReactNode;
}

interface StepContentWrapperProps {
    isCompleted: boolean;
    currentStep: number;
    direction: number;
    children: React.ReactNode;
    className?: string;
}

interface SlideTransitionProps {
    children: React.ReactNode;
    direction: number;
    onHeightReady: (height: number) => void;
}

interface StepIndicatorProps {
    step: number;
    currentStep: number;
    onClickStep: (step: number) => void;
    disableStepIndicators: boolean;
}

interface StepConnectorProps {
    isComplete: boolean;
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
                                    backButtonText = 'Back',
                                    nextButtonText = 'Continue',
                                    disableStepIndicators = false,
                                    renderStepIndicator,
                                }: StepperProps) {
    const [currentStep, setCurrentStep] = useState(initialStep);
    const [direction, setDirection] = useState(0);
    const stepsArray = Children.toArray(children);
    const totalSteps = stepsArray.length;
    const isCompleted = currentStep > totalSteps;
    const isLastStep = currentStep === totalSteps;

    const updateStep = (newStep: number) => {
        setCurrentStep(newStep);
        if (newStep > totalSteps) {
            onFinalStepCompleted();
        } else {
            onStepChange(newStep);
        }
    };

    const handleBack = () => {
        if (currentStep > 1) {
            setDirection(-1);
            updateStep(currentStep - 1);
        }
    };

    const handleNext = () => {
        if (onBeforeNext) {
            onBeforeNext(() => {
                setDirection(1)
                updateStep(currentStep + 1)
            })
            return
        }
        if (!isLastStep) {
            setDirection(1)
            updateStep(currentStep + 1)
        }
    };

    const handleComplete = () => {
        if (onBeforeNext) {
            onBeforeNext(() => {
                setDirection(1);
                updateStep(totalSteps + 1);
            });
            return;
        }
        setDirection(1);
        updateStep(totalSteps + 1);
    };

    return (
        <div className="flex min-h-full flex-1 flex-col items-center justify-center p-4 sm:aspect-[4/3] md:aspect-[2/1]">
            <div className={`mx-auto w-full max-w-md rounded-3xl border border-[#222] shadow-xl ${stepCircleContainerClassName}`}>

                {/* Step indicators */}
                <div className={`flex w-full items-center p-8 ${stepContainerClassName}`}>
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
                                        onClickStep={(clicked) => {
                                            setDirection(clicked > currentStep ? 1 : -1);
                                            updateStep(clicked);
                                        }}
                                    />
                                )}
                                {isNotLastStep && <StepConnector isComplete={currentStep > stepNumber} />}
                            </React.Fragment>
                        );
                    })}
                </div>

                {/* Step content */}
                <div className="h-64 relative overflow-hidden">
                    <StepContentWrapper
                        isCompleted={isCompleted}
                        currentStep={currentStep}
                        direction={direction}
                        className={`relative overflow-hidden ${contentClassName}`}
                    >
                        {stepsArray[currentStep - 1]}
                    </StepContentWrapper>
                </div>

                {/* Footer */}
                {!isCompleted && (
                    <div className={`px-8 pb-8 ${footerClassName}`}>
                        <div className={`mt-10 flex ${currentStep !== 1 ? 'justify-between' : 'justify-end'}`}>
                            {currentStep !== 1 && (
                                <button
                                    onClick={handleBack}
                                    className="rounded px-2 py-1 text-neutral-400 transition-all duration-300 hover:text-neutral-600 disabled:pointer-events-none disabled:opacity-50"
                                    {...backButtonProps}
                                >
                                    {backButtonText}
                                </button>
                            )}
                            <button
                                onClick={isLastStep ? handleComplete : handleNext}
                                className="flex items-center justify-center rounded-full bg-[#5227FF] px-4 py-1.5 font-medium tracking-tight text-white transition-all duration-300 hover:opacity-90 active:opacity-80"
                                {...nextButtonProps}
                            >
                                {isLastStep ? 'Complete' : nextButtonText}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function StepContentWrapper({ isCompleted, currentStep, direction, children, className }: StepContentWrapperProps) {
    const [parentHeight, setParentHeight] = useState(0)

    return (
        <div
            className={className}
            style={{
                position: 'relative',
                overflow: 'hidden',
                height: isCompleted ? 0 : parentHeight || 'auto'
            }}
        >
            <AnimatePresence initial={false} mode="sync" custom={direction}>
                {!isCompleted && (
                    <SlideTransition
                        key={currentStep}
                        direction={direction}
                        onHeightReady={(h) => setParentHeight(h)}
                    >
                        {children}
                    </SlideTransition>
                )}
            </AnimatePresence>
        </div>
    )
}

function SlideTransition({ children, direction, onHeightReady }: SlideTransitionProps) {
    const containerRef = useRef<HTMLDivElement>(null)

    useLayoutEffect(() => {
        if (containerRef.current) {
            onHeightReady(containerRef.current.offsetHeight)
        }
    }, [children])

    return (
        <motion.div
            ref={containerRef}
            custom={direction}
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.4 }}
            style={{ position: 'absolute', left: 0, right: 0, top: 0 }}
        >
            {children}
        </motion.div>
    )
}

const stepVariants = {
    enter: (dir: number) => ({ x: dir >= 0 ? '-100%' : '100%', opacity: 0 }),
    center: { x: '0%', opacity: 1 },
    exit: (dir: number) => ({ x: dir >= 0 ? '50%' : '-50%', opacity: 0 }),
};

export function Step({ children }: StepProps) {
    return <div className="px-8">{children}</div>;
}

function StepIndicator({ step, currentStep, onClickStep, disableStepIndicators }: StepIndicatorProps) {
    const status = currentStep === step ? 'active' : currentStep < step ? 'inactive' : 'complete';

    return (
        <motion.div
            onClick={() => { if (step !== currentStep && !disableStepIndicators) onClickStep(step); }}
            className="relative cursor-pointer outline-none"
            animate={status}
            initial={false}
        >
            <motion.div
                variants={{
                    inactive: { scale: 1, backgroundColor: '#222', color: '#a3a3a3' },
                    active: { scale: 1, backgroundColor: '#5227FF', color: '#5227FF' },
                    complete: { scale: 1, backgroundColor: '#5227FF', color: '#3b82f6' },
                }}
                transition={{ duration: 0.3 }}
                className="flex h-8 w-8 items-center justify-center rounded-full font-semibold"
            >
                {status === 'complete' ? (
                    <CheckIcon className="h-4 w-4 text-white" />
                ) : status === 'active' ? (
                    <div className="h-3 w-3 rounded-full bg-white" />
                ) : (
                    <span className="text-sm">{step}</span>
                )}
            </motion.div>
        </motion.div>
    );
}

function StepConnector({ isComplete }: StepConnectorProps) {
    return (
        <div className="relative mx-2 h-0.5 flex-1 overflow-hidden rounded bg-zinc-600">
            <motion.div
                className="absolute left-0 top-0 h-full"
                variants={{
                    incomplete: { width: 0, backgroundColor: 'transparent' },
                    complete: { width: '100%', backgroundColor: '#5227FF' },
                }}
                initial={false}
                animate={isComplete ? 'complete' : 'incomplete'}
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