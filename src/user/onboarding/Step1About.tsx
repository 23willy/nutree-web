"use client";

import {z} from "zod";

const stepSchema = z.object({
    name: z.string().min(1),
    age: z.number().min(16).max(140),
    gender: z.enum(["male", "female"])
})

export default function Step1About() {
    //TODO: either pull types from OnboardingStore or UserStore

    return (
        <div>
            Step 1 About
        </div>
    )
}