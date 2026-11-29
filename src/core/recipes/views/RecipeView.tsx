"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/fluid-button";
import { cn } from "@/lib/utils";
import { typeClass } from "@/lib/type-scale";
import { fontWeights } from "@/lib/font-weight";
import { useMounted } from "@/hooks/useMounted";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { NEW_RECIPE_ID, Recipe, useRecipeStore } from "@/core/recipes/stores/RecipeStore";
import { ChatRecipe } from "@/core/chat/chat.schema";
import { RecipeDetails } from "@/core/recipes/components/RecipeDetails";
import { EditToaster, RecipeEditor } from "@/core/recipes/components/RecipeEditor";

const emptyDraft: ChatRecipe = { name: "", servings: 2, ingredients: [{ name: "", amount: null, unit: "piece" }] };

function RecipePage({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-0 flex-1 overflow-y-auto">
            <article className="typeset mx-auto w-full max-w-3xl px-4 pt-24 pb-16 text-foreground">
                {children}
            </article>
            <EditToaster></EditToaster>
        </div>
    );
}

// stored only on Save, then the URL switches to the real id
function NewRecipe({ name = "" }: { name?: string }) {
    const router = useRouter();
    const [draft] = useState<ChatRecipe>({ ...emptyDraft, name });
    const createRecipe = useRecipeStore((state) => state.createRecipe);

    function save(recipe: ChatRecipe) {
        router.replace("/recipes?id=" + createRecipe(recipe));
    }

    return (
        <RecipePage>
            <RecipeEditor recipe={draft} isNew onSave={save} onCancel={() => router.replace("/recipes")}></RecipeEditor>
        </RecipePage>
    );
}

function OpenRecipe({ recipe }: { recipe: Recipe }) {
    const [editing, setEditing] = useState(false);
    const updateRecipe = useRecipeStore((state) => state.updateRecipe);

    function save(next: ChatRecipe) {
        updateRecipe(recipe.id, next);
        setEditing(false);
    }

    return (
        <RecipePage>
            {editing && <RecipeEditor recipe={recipe} onSave={save} onCancel={() => setEditing(false)}></RecipeEditor>}
            {!editing && <RecipeDetails recipe={recipe} onEdit={() => setEditing(true)}></RecipeDetails>}
        </RecipePage>
    );
}

function EmptyRecipe() {
    const { t } = useTranslation("chat");
    const router = useRouter();

    return (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-4 text-center">
            <h1 className={typeClass("title")} style={{ fontVariationSettings: fontWeights.semibold }}>
                {t("recipe.emptyHeading")}
            </h1>
            <p className={cn(typeClass("body"), "text-muted-foreground")}>{t("recipe.emptySubtitle")}</p>
            <Button variant="secondary" leadingIcon={Plus} className="mt-4" onClick={() => router.push("/recipes?id=" + NEW_RECIPE_ID)}>
                {t("sidebar.newRecipe")}
            </Button>
        </div>
    );
}

export function RecipeView({ id, name }: { id?: string; name?: string }) {
    const mounted = useMounted();
    const recipe = useRecipeStore((state) => state.recipes.find((item) => item.id === id));

    if (!mounted) {
        return null;
    }
    if (id === NEW_RECIPE_ID) {
        return <NewRecipe name={name}></NewRecipe>;
    }
    if (!recipe) {
        return <EmptyRecipe></EmptyRecipe>;
    }
    return <OpenRecipe key={recipe.id} recipe={recipe}></OpenRecipe>;
}
