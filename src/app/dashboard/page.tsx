"use client";

import { useAuth } from "@/core/auth/hooks/useAuth";

export default function DashboardPage() {

    const {logout} = useAuth();

    return (
        <div>
            <div>
                Dashboard
            </div>
            <div>
                <button onClick={logout}>Logout</button>
            </div>
        </div>
    )
}