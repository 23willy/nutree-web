"use client";

import { RecipesView } from "@/core/recipes/views/RecipesView";

export default function RecipesPage() {
    return (
        <div className="flex flex-col min-h-screen">
            <RecipesView />
        </div>
    );
}
