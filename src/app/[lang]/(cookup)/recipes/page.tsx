import { RecipeView } from "@/core/recipes/views/RecipeView";

export default async function RecipesPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
    const { id } = await searchParams;
    return <RecipeView id={id}></RecipeView>;
}
