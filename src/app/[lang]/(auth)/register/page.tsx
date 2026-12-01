"use client";

import RegisterView from "@/features/auth/views/RegisterView";

import { Header } from "@/components/nav/Header";
import {Footer} from "@/components/nav/Footer";

export default function RegisterPage() {
    return (
        <div>
            <Header />
            <RegisterView />
            <Footer />
        </div>
    );
}