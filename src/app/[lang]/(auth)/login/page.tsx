"use client";

import LoginView from "@/features/auth/views/LoginView";

import {Header} from "@/components/nav/Header";
import {Footer} from "@/components/nav/Footer";

export default function LoginPage() {
    return (
        <div>
            <Header />
            <LoginView />
            <Footer />
        </div>
    );
}