"use client";

import { useAuth } from "@/core/auth/hooks/useAuth";
import MapView from "@/core/maps/views/MapView";
import {TodoList} from "@/components/TodoList";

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
            <div>
                <MapView>
                </MapView>
            </div>
            <div>
                <TodoList>

                </TodoList>
            </div>
        </div>
    )
}