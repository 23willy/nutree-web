"use client";

import { Suspense } from "react";
import ResetPasswordView from "@/features/auth/views/ResetPasswordView";

import { Header } from "@/components/nav/Header";
import { Footer } from "@/components/nav/Footer";

export default function ResetPasswordPage() {
    return (
        <div>
            <Header />
            <Suspense fallback={null}>
                <ResetPasswordView />
            </Suspense>
            <Footer />
        </div>
    );
}