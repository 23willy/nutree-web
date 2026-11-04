"use client";

import { Suspense } from "react";
import ResetPasswordView from "@/core/auth/views/ResetPasswordView";

import { Header } from "@/components/nav/header";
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