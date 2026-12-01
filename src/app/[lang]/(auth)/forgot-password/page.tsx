"use client";

import ForgotPasswordView from "@/features/auth/views/ForgotPasswordView";

import { Header } from "@/components/nav/Header";
import { Footer } from "@/components/nav/Footer";

export default function ForgotPasswordPage() {
    return (
        <div>
            <Header />
            <ForgotPasswordView />
            <Footer />
        </div>
    );
}