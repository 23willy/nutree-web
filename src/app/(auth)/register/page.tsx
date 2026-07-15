"use client";

import RegisterView from "@/core/auth/views/RegisterView";

import { Header } from "@/components/nav/header";
import {MotionFooter} from "@/components/nav/MotionFooter";

export default function RegisterPage() {
    return (
        <div>
            <Header />
            <RegisterView />
            <MotionFooter />
        </div>
    );
}