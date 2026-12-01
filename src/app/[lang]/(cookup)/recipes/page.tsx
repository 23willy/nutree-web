import { RecipeView } from "@/features/recipe/views/RecipeView";

export default async function RecipesPage({ searchParams }: { searchParams: Promise<{ id?: string; name?: string }> }) {
    const { id, name } = await searchParams;
    return <RecipeView id={id} name={name}></RecipeView>;
}
