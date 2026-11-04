"use client";

import RegisterView from "@/core/auth/views/RegisterView";

import { Header } from "@/components/nav/header";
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