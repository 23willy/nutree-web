import { Suspense, useRef, useState, type MouseEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CookingPot, Maximize2, Minus, Plus, Trash2, type LucideIcon } from "lucide-react";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSkeleton,
    SidebarMenuSub,
    SidebarMenuSubItem,
    SidebarTrigger,
    useSidebar
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/fluid-button";
import { Tooltip, TooltipGroup } from "@/components/ui/tooltip";
import { useTouchPrimary } from "@/hooks/use-touch-primary";
import { useMounted } from "@/hooks/useMounted";
import { typeClass } from "@/lib/type-scale";
import { useRoutePathname, useTranslation } from "@/features/settings/hooks/useTranslation";
import { Chat, useChatStore } from "@/features/chat/stores/ChatStore";
import { NEW_RECIPE_ID, Recipe, useRecipeStore } from "@/features/recipe/stores/RecipeStore";
import { useReorderGlide } from "@/features/content/components/ContentSidebar";
import { ChatIngredient } from "@/features/chat/chat.schemas";
import { formatAmount } from "@/features/chat/components/RecipeCard";
import { AddToBoardMenu } from "@/features/recipe/components/AddToBoardMenu";

export function chatTitle(chat: Chat): string {
    return chat.messages.at(0)?.text ?? "";
}

function EmptyLine({ text }: { text: string }) {
    return <p className={cn(typeClass("caption"), "px-2 py-1 text-muted-foreground")}>{text}</p>;
}

function LoadingRows({ count }: { count: number }) {
    return Array.from({ length: count }, (_, index) => (
        <SidebarMenuItem key={index}>
            <SidebarMenuSkeleton />
        </SidebarMenuItem>
    ));
}

type IconButtonProps = {
    label: string;
    icon: LucideIcon;
    disabled?: boolean;
    onClick?: () => void;
};

export function IconButton({ label, icon: Icon, disabled, onClick }: IconButtonProps) {
    return (
        <Tooltip content={label}>
            <Button type="button" variant="ghost" size="icon-compact" aria-label={label} disabled={disabled} onClick={onClick}>
                <Icon />
            </Button>
        </Tooltip>
    );
}

function keepHighlightOnRecipe(event: MouseEvent) {
    event.stopPropagation();
}

function IngredientRow({ ingredient }: { ingredient: ChatIngredient }) {
    const { translations } = useTranslation("chat");

    return (
        <li>
            <div className={cn(typeClass("caption"), "flex justify-between gap-3 px-2 py-1 text-muted-foreground")}>
                <span>{ingredient.name}</span>
                <span className="tabular-nums">{formatAmount(ingredient, translations.units)}</span>
            </div>
        </li>
    );
}

export function scaledAmount(amount: number | null, factor: number): number | null {
    if (amount === null) {
        return null;
    }

    const scaled = amount * factor;

    if (scaled >= 10) {
        return Math.round(scaled);
    }
    return Math.round(scaled * 10) / 10;
}

function StepButton({ label, icon: Icon, disabled, onClick }: IconButtonProps) {
    return (
        <button
            type="button"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors duration-80 hover:bg-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
            <Icon size={14} />
        </button>
    );
}

export function ServingsStepper({ servings, onChange }: { servings: number; onChange: (servings: number) => void }) {
    const { t } = useTranslation("chat");

    return (
        <div role="group" aria-label={t("recipe.servings", { count: servings })} className="flex h-6 items-center rounded-md">
            <StepButton label={t("recipe.fewerServings")} icon={Minus} disabled={servings === 1} onClick={() => onChange(servings - 1)} />
            <span className={cn(typeClass("caption"), "flex min-w-9 items-center justify-center gap-1 text-muted-foreground tabular-nums")}>
                <CookingPot size={12} aria-hidden />
                {servings}
            </span>
            <StepButton label={t("recipe.moreServings")} icon={Plus} onClick={() => onChange(servings + 1)} />
        </div>
    );
}

function RecipeDetails({ recipe, onOpen }: { recipe: Recipe; onOpen: () => void }) {
    const { t } = useTranslation("chat");
    const [servings, setServings] = useState(recipe.servings);
    const factor = servings / recipe.servings;

    return (
        <>
            <SidebarMenuSubItem>
                <SidebarMenuSub>
                    {recipe.ingredients.map((ingredient, index) => (
                        <IngredientRow key={index} ingredient={{ ...ingredient, amount: scaledAmount(ingredient.amount, factor) }} />
                    ))}
                </SidebarMenuSub>
            </SidebarMenuSubItem>
            <li>
                <TooltipGroup>
                    <div className="flex h-8 items-center justify-between pr-1 pl-1">
                        <ServingsStepper servings={servings} onChange={setServings} />
                        <div className="flex items-center">
                            <AddToBoardMenu recipe={recipe} servings={servings}></AddToBoardMenu>
                            <IconButton label={t("recipe.open")} icon={Maximize2} onClick={onOpen}></IconButton>
                        </div>
                    </div>
                </TooltipGroup>
            </li>
        </>
    );
}

export function ChatSidebarTrigger() {
    const { isMobile, open } = useSidebar();

    if (!isMobile && open) {
        return null;
    }
    return <SidebarTrigger className="absolute top-15 left-2 z-30 bg-background/70 backdrop-blur-xl" />;
}

export function useRemoveRecipe() {
    const { t } = useTranslation("chat");
    const router = useRouter();
    const recipes = useRecipeStore((state) => state.recipes);
    const removeRecipe = useRecipeStore((state) => state.removeRecipe);
    const restoreRecipe = useRecipeStore((state) => state.restoreRecipe);

    return function remove(recipe: Recipe, wasOpen: boolean) {
        const index = recipes.indexOf(recipe);

        function undo() {
            restoreRecipe(recipe, index);
            if (wasOpen) {
                router.replace("/recipes?id=" + recipe.id);
            }
        }

        removeRecipe(recipe.id);
        if (wasOpen) {
            router.replace("/recipes");
        }
        toast(t("sidebar.recipeDeleted"), { action: { label: t("sidebar.undo"), onClick: undo } });
    };
}

function RecipeRows() {
    const { t } = useTranslation("chat");
    const { setOpenMobile } = useSidebar();
    const router = useRouter();
    const touch = useTouchPrimary();
    const mounted = useMounted();
    const activeId = useSearchParams().get("id");
    const onRecipesPage = useRoutePathname() === "/recipes";

    const recipes = useRecipeStore((state) => state.recipes);
    const remove = useRemoveRecipe();

    const [openRecipeId, setOpenRecipeId] = useState<string | null>(null);

    function toggleRecipe(id: string) {
        setOpenRecipeId(openRecipeId === id ? null : id);
    }

    function openRecipe(id: string) {
        router.push("/recipes?id=" + id);
        setOpenMobile(false);
    }

    return (
        <>
            {mounted && recipes.length === 0 && <EmptyLine text={t("sidebar.noRecipes")} />}
            <SidebarMenu>
                {!mounted && <LoadingRows count={2} />}
                {recipes.map((recipe) => {
                    if (onRecipesPage) {
                        return (
                            <SidebarMenuItem key={recipe.id}>
                                <SidebarMenuButton isActive={recipe.id === activeId} onClick={() => openRecipe(recipe.id)}>
                                    {recipe.name}
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        );
                    }

                    const open = recipe.id === openRecipeId;

                    return (
                        <SidebarMenuItem key={recipe.id}>
                            <SidebarMenuButton isActive={recipe.id === activeId} aria-expanded={open} onClick={() => toggleRecipe(recipe.id)}>
                                {recipe.name}
                            </SidebarMenuButton>
                            <SidebarMenuAction showOnHover={!touch} aria-label={t("sidebar.delete")} onClick={() => remove(recipe, recipe.id === activeId)}>
                                <Trash2 />
                            </SidebarMenuAction>
                            <SidebarMenuSub open={open} className="ml-0 border-l-0 pl-0" onMouseMove={keepHighlightOnRecipe}>
                                <RecipeDetails recipe={recipe} onOpen={() => openRecipe(recipe.id)}></RecipeDetails>
                            </SidebarMenuSub>
                        </SidebarMenuItem>
                    );
                })}
            </SidebarMenu>
        </>
    );
}

export function ChatSidebar() {
    const { t } = useTranslation("chat");
    const { setOpenMobile } = useSidebar();
    const touch = useTouchPrimary();
    const mounted = useMounted();

    const chats = useChatStore((state) => state.chats);
    const activeChatId = useChatStore((state) => state.activeChatId);
    const newChat = useChatStore((state) => state.newChat);
    const openChat = useChatStore((state) => state.openChat);
    const deleteChat = useChatStore((state) => state.deleteChat);
    const restoreChat = useChatStore((state) => state.restoreChat);

    const router = useRouter();
    const pathname = useRoutePathname();
    const onChatPage = pathname === "/chat";
    const recipesFirst = pathname === "/recipes";

    const contentRef = useRef<HTMLDivElement>(null);
    useReorderGlide(contentRef, pathname);

    function goToChat() {
        if (!onChatPage) {
            router.push("/chat");
        }
    }

    function startChat() {
        newChat();
        goToChat();
        setOpenMobile(false);
    }

    function startRecipe() {
        router.push("/recipes?id=" + NEW_RECIPE_ID);
        setOpenMobile(false);
    }

    function showChat(id: string) {
        openChat(id);
        goToChat();
        setOpenMobile(false);
    }

    function removeChat(chat: Chat) {
        const index = chats.indexOf(chat);
        const wasOpen = chat.id === activeChatId;

        function undo() {
            restoreChat(chat, index);
            if (wasOpen) {
                openChat(chat.id);
            }
        }

        deleteChat(chat.id);
        toast(t("sidebar.chatDeleted"), { action: { label: t("sidebar.undo"), onClick: undo } });
    }

    const chatGroup = (
        <SidebarGroup key="chats" data-glide="chats" collapsible>
            <SidebarGroupLabel>{t("sidebar.chats")}</SidebarGroupLabel>
            {mounted && chats.length === 0 && <EmptyLine text={t("sidebar.noChats")}></EmptyLine>}
            <SidebarMenu>
                {!mounted && <LoadingRows count={3}></LoadingRows>}
                {chats.map((chat) => (
                    <SidebarMenuItem key={chat.id}>
                        <SidebarMenuButton isActive={onChatPage && chat.id === activeChatId} onClick={() => showChat(chat.id)}>
                            {chatTitle(chat)}
                        </SidebarMenuButton>
                        {onChatPage && (
                            <SidebarMenuAction showOnHover={!touch} aria-label={t("sidebar.delete")} onClick={() => removeChat(chat)}>
                                <Trash2></Trash2>
                            </SidebarMenuAction>
                        )}
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );

    const recipeGroup = (
        <SidebarGroup key="recipes" data-glide="recipes" collapsible>
            <SidebarGroupLabel>{t("sidebar.recipes")}</SidebarGroupLabel>
            <Suspense fallback={<SidebarMenu><LoadingRows count={2}></LoadingRows></SidebarMenu>}>
                <RecipeRows></RecipeRows>
            </Suspense>
        </SidebarGroup>
    );

    const groups = recipesFirst ? [recipeGroup, chatGroup] : [chatGroup, recipeGroup];

    return (
        <Sidebar className="top-14 h-[calc(100svh-3.5rem)] bg-surface-0">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        {recipesFirst && <SidebarMenuButton icon={Plus} onClick={startRecipe}>{t("sidebar.newRecipe")}</SidebarMenuButton>}
                        {!recipesFirst && <SidebarMenuButton icon={Plus} onClick={startChat}>{t("sidebar.newChat")}</SidebarMenuButton>}
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent ref={contentRef}>
                {groups}
            </SidebarContent>
        </Sidebar>
    );
}
