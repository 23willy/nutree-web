"use client";

import ForgotPasswordView from "@/core/auth/views/ForgotPasswordView";

import { Header } from "@/components/nav/header";
import { MotionFooter } from "@/components/nav/MotionFooter";

export default function ForgotPasswordPage() {
    return (
        <div>
            <Header />
            <ForgotPasswordView />
            <MotionFooter />
        </div>
    );
}