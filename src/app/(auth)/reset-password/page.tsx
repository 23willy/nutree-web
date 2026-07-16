"use client";

import { Suspense } from "react";
import ResetPasswordView from "@/core/auth/views/ResetPasswordView";

import { Header } from "@/components/nav/header";
import { MotionFooter } from "@/components/nav/MotionFooter";

export default function ResetPasswordPage() {
    return (
        <div>
            <Header />
            <Suspense fallback={null}>
                <ResetPasswordView />
            </Suspense>
            <MotionFooter />
        </div>
    );
}