"use client";

import ForgotPasswordView from "@/core/auth/views/ForgotPasswordView";

import { Header } from "@/components/nav/header";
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