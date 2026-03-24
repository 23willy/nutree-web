"use client";

import Stepper, { Step } from "@/components/ui/Stepper";

export default function Page() {
    return (
        <div>
            <Stepper
                initialStep={1}
                onFinalStepCompleted={() => console.log("Ready to go!")}
                backButtonText="Go Back"
                nextButtonText="Next Step"

            >
                <Step>
                    <h1>1. About you</h1>
                    <p>This is the first step.</p>
                </Step>
                <Step>
                    <h1>2. Your data</h1>
                    <p>Height, weight, gender etc.</p>
                </Step>
                <Step>
                    <h1>3. Your goals and diet</h1>
                    <p>3 Checkboxes: more healthy, sustainable & cheap + for each options: f.ex. budget</p>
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