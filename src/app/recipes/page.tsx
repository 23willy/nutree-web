"use client";

import LandscapeScene from "@/components/ui/LandscapeScene";

export default function RecipesPage() {
    return (
        <div className="flex flex-col min-h-screen">
            <div className="h-72 w-full">
                <LandscapeScene/>
            </div>

            <div className="flex flex-1 items-center justify-center text-foreground/40 text-sm">
                Recipes coming soon
            </div>
        </div>
    );
}
