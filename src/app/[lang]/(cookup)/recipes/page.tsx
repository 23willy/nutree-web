import { RecipeView } from "@/core/recipes/views/RecipeView";

export default async function RecipesPage({ searchParams }: { searchParams: Promise<{ id?: string; name?: string }> }) {
    const { id, name } = await searchParams;
    return <RecipeView id={id} name={name}></RecipeView>;
}
