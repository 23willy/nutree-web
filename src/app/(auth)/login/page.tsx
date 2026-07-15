"use client";

import LoginView from "@/core/auth/views/LoginView";

import {Header} from "@/components/nav/header";
import {MotionFooter} from "@/components/nav/MotionFooter";

export default function LoginPage() {
    return (
        <div>
            <Header />
            <LoginView />
            <MotionFooter />
        </div>
    );
}