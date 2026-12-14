"use client";

import { Suspense } from "react";
import LoginView from "@/features/auth/views/LoginView";

import {Header} from "@/components/nav/Header";
import {Footer} from "@/components/nav/Footer";

export default function LoginPage() {
    return (
        <div>
            <Header />
            <Suspense fallback={null}>
                <LoginView />
            </Suspense>
            <Footer />
        </div>
    );
}