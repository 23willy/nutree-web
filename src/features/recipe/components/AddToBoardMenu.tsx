import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderInput, Loader2 } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/fluid-button";
import { Tooltip } from "@/components/ui/tooltip";
import { DropdownContent, DropdownLabel, DropdownMenu, DropdownTrigger } from "@/components/ui/dropdown";
import { DropdownEmpty, DropdownSearch } from "@/components/ui/dropdown-search";
import { MenuItem } from "@/components/ui/menu-item";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { useBoards } from "@/features/board/hooks/useBoards";
import { importRecipe } from "@/features/board/collaboration.client";
import { BoardSummary } from "@/features/board/types";
import { ChatRecipe } from "@/features/chat/chat.schemas";
import { unitLabel, type UnitLabels } from "@/features/chat/components/RecipeCard";
import { scaledAmount } from "@/features/chat/components/ChatSidebar";
import type { ParsedRecipe } from "@/features/recipe/types/recipeExport";

export const SEARCH_FROM = 8;

// the board only takes name + ingredients, at the servings the stepper shows
function toBoardRecipe(recipe: ChatRecipe, servings: number, units: UnitLabels): ParsedRecipe {
    const factor = servings / recipe.servings;

    return {
        recipeTitle: recipe.name,
        ingredients: recipe.ingredients.map((ingredient) => {
            const amount = scaledAmount(ingredient.amount, factor);

            return {
                name: ingredient.name,
                amount: amount === null ? "" : String(amount),
                unit: unitLabel(ingredient.unit, amount, units),
                extra: ingredient.extra
            };
        })
    };
}

// adds a recipe to a board and confirms it in a toast with a link to the board, sending is true while it runs
export function useSendToBoard() {
    const { t, translations } = useTranslation("chat");
    const router = useRouter();
    const [sending, setSending] = useState(false);

    async function send(recipe: ChatRecipe, servings: number, board: BoardSummary) {
        setSending(true);

        try {
            await importRecipe(board.id, toBoardRecipe(recipe, servings, translations.units));
            toast.success(t("recipe.addedToBoard", { board: board.title }), {
                action: { label: t("recipe.openBoard"), onClick: () => router.push("/board?document=" + board.id) }
            });
        } catch {
            toast.error(t("recipe.addFailed"));
        } finally {
            setSending(false);
        }
    }

    return { sending, send };
}

// returns the boards a recipe can be added to, last edited first, and the ones whose title matches the search
export function useBoardTargets(query: string) {
    const { boards } = useBoards();

    const targets = boards
        .filter((board) => board.role !== "viewer")
        .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const shown = targets.filter((board) => board.title.toLowerCase().includes(query.trim().toLowerCase()));

    return { targets, shown };
}

type AddToBoardMenuProps = {
    recipe: ChatRecipe;
    servings: number;
};

export function AddToBoardMenu({ recipe, servings }: AddToBoardMenuProps) {
    const { t } = useTranslation("chat");
    const { sending, send } = useSendToBoard();

    const [query, setQuery] = useState("");
    const { targets, shown } = useBoardTargets(query);

    return (
        <DropdownMenu>
            <Tooltip content={t("recipe.addToBoard")}>
                <DropdownTrigger
                    disabled={sending}
                    render={
                        <Button type="button" variant="ghost" size="icon-compact" aria-label={t("recipe.addToBoard")}>
                            {sending ? <Loader2 className="animate-spin" /> : <FolderInput />}
                        </Button>
                    }
                ></DropdownTrigger>
            </Tooltip>
            <DropdownContent align="end" className="w-56">
                <DropdownLabel>{t("recipe.addToBoard")}</DropdownLabel>
                {targets.length >= SEARCH_FROM && (
                    <DropdownSearch value={query} onValueChange={setQuery} placeholder={t("recipe.searchBoards")}></DropdownSearch>
                )}
                {targets.length === 0 && <MenuItem index={0} label={t("recipe.noBoards")} disabled></MenuItem>}
                {targets.length > 0 && shown.length === 0 && <DropdownEmpty>{t("recipe.noBoardsFound")}</DropdownEmpty>}
                {shown.map((board, index) => (
                    <MenuItem key={board.id} index={index} label={board.title} onSelect={() => send(recipe, servings, board)}></MenuItem>
                ))}
            </DropdownContent>
        </DropdownMenu>
    );
}
