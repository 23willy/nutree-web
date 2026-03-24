"use client";

import Stepper, { Step } from "@/components/ui/Stepper";

export default function Page() {
    return (
        <div>
            <Stepper
                initialStep={1}
                onFinalStepCompleted={() => console.log("Final step completed!")}
                backButtonText="Go Back"
                nextButtonText="Next Step"

            >
                <Step>
                    <h1>Step 1</h1>
                    <p>This is the first step.</p>
                </Step>
                <Step>
                    <h1>Step 2</h1>
                    <p>This is the second step.</p>
                </Step>
                <Step>
                    <h1>Step 3</h1>
                    <p>This is the third step.</p>
                </Step>
            </Stepper>
        </div>
    )
}