"use client";

import LoginView from "@/core/auth/views/LoginView";

import {Header} from "@/components/nav/header";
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