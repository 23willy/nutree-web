"use client";

import { useLayoutEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useRouter } from "next/navigation";

import GlassFolder, { GlassDesk, type FolderFile } from "@/components/glass-folder-cards";
import { Footer } from "@/components/nav/Footer";
import { Header } from "@/components/nav/header";
import { boardErrorKey, createBoard, deleteBoard, useBoards } from "@/board/hooks/useBoards";
import { pickModel, sendMessage } from "@/core/chat/actions/sendMessage";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { useSettingsStore } from "@/core/settings/stores/SettingsStore";
import { BoardSummary } from "@/board/types";
import { chatTitle } from "@/core/chat/components/ChatSidebar";
import { Chat, useChatStore } from "@/core/chat/stores/ChatStore";
import { useSendToBoard } from "@/core/recipes/components/AddToBoardMenu";
import { NEW_RECIPE_ID, Recipe, useRecipeStore } from "@/core/recipes/stores/RecipeStore";
import { flattenOffers, type FlatOffer } from "@/core/maps/types/Offer";
import { SUPERMARKET_BRANDS } from "@/core/maps/types/SuperMarket";
import offersData from "@/data/maps/offers.json";
import { useLocale, useTranslation } from "@/core/settings/hooks/useTranslation";
import { LOCALE_META } from "@/locales/registry";
import breakfast from "@/assets/not-found/pexels-amine-kubranur-cakiroglu.jpg";
import meadow from "@/assets/not-found/pexels-yunustug.jpg";

type SheetLook = Pick<FolderFile, "art" | "tone">;

const SHEET_LOOKS: SheetLook[] = [{ tone: "dark" }, {}];

// returns the sheet look for a position, repeating the pattern
function lookAt(looks: SheetLook[], index: number): SheetLook {
    return looks[index % looks.length];
}

// returns how much cheaper an offer is than its old price, 0 without an old price
function discountOf(offer: FlatOffer): number {
    if (!offer.product.original_price) {
        return 0;
    }
    return 1 - offer.product.price / offer.product.original_price;
}

const OFFERS = flattenOffers(offersData, []).toSorted((a, b) => discountOf(a) - discountOf(b));

// returns when a chat was last written in, 0 for an empty chat
function lastActivity(chat: Chat): number {
    return chat.messages.at(-1)?.createdAt ?? 0;
}

export function DashboardView() {
    const dashboard = useTranslation("dashboard").translations;
    const chat = useTranslation("chat").translations;
    const boardsText = useTranslation("boards").translations;
    const { rt } = useTranslation("feedback");
    const router = useRouter();
    const locale = useLocale();

    const chats = useChatStore((state) => state.chats);
    const openChat = useChatStore((state) => state.openChat);
    const newChat = useChatStore((state) => state.newChat);
    const openSettings = useSettingsStore((state) => state.setSettingsDialogOpened);
    const deleteChat = useChatStore((state) => state.deleteChat);
    const restoreChat = useChatStore((state) => state.restoreChat);
    const recipes = useRecipeStore((state) => state.recipes);
    const removeRecipe = useRecipeStore((state) => state.removeRecipe);
    const restoreRecipe = useRecipeStore((state) => state.restoreRecipe);
    const { boards } = useBoards();
    const [hiddenBoards, setHiddenBoards] = useState<string[]>([]);
    const { send } = useSendToBoard();

    useLayoutEffect(() => {
        void useChatStore.persist.rehydrate();
        void useRecipeStore.persist.rehydrate();
    }, []);

    const shortDate = useMemo(
        () => new Intl.DateTimeFormat(LOCALE_META[locale].tag, { day: "numeric", month: "short" }),
        [locale]
    );

    const shownChats = chats
        .filter((item) => item.messages.length > 0)
        .toSorted((a, b) => lastActivity(a) - lastActivity(b));
    const shownBoards = boards
        .filter((board) => !hiddenBoards.includes(board.id))
        .toSorted((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    const shownRecipes = recipes.toSorted((a, b) => (a.savedAt ?? 0) - (b.savedAt ?? 0));

    function chatFile(item: Chat, index: number): FolderFile {
        return { id: item.id, name: chatTitle(item), meta: shortDate.format(lastActivity(item)), ...lookAt(SHEET_LOOKS, index) };
    }

    function boardFile(board: BoardSummary, index: number): FolderFile {
        let owner = board.ownerName;
        if (board.role === "owner") {
            owner = dashboard.ownerYou;
        }

        let meta = shortDate.format(new Date(board.updatedAt));
        if (owner) {
            meta = owner + " · " + meta;
        }

        return { id: board.id, name: board.title, meta, ...lookAt(SHEET_LOOKS, index) };
    }

    function recipeFile(recipe: Recipe, index: number): FolderFile {
        let meta: string | undefined;
        if (recipe.savedAt) {
            meta = shortDate.format(recipe.savedAt);
        }

        return { id: recipe.id, name: recipe.name, meta, ...lookAt(SHEET_LOOKS, index) };
    }

    const euros = new Intl.NumberFormat(LOCALE_META[locale].tag, { style: "currency", currency: "EUR" });

    function offerFile(offer: FlatOffer, index: number): FolderFile {
        let name = offer.product.names.en;
        if (locale === "German") {
            name = offer.product.names.de;
        }

        let meta = euros.format(offer.product.price / 100);
        const store = SUPERMARKET_BRANDS.find((brand) => brand.id === offer.supermarket);
        if (store) {
            meta = store.label + " · " + meta;
        }

        let was: string | undefined;
        if (offer.product.original_price) {
            was = euros.format(offer.product.original_price / 100);
        }

        return { id: offer.id, name, meta, was, ...lookAt(SHEET_LOOKS, index) };
    }

    function showOffers() {
        router.push("/map");
    }

    function showChat(file: FolderFile) {
        if (!file.id) {
            return;
        }
        openChat(file.id);
        router.push("/chat");
    }

    function showBoard(file: FolderFile) {
        if (!file.id) {
            return;
        }
        router.push("/board?document=" + file.id);
    }

    function recipeOf(file: FolderFile): Recipe | undefined {
        return recipes.find((recipe) => recipe.id === file.id);
    }

    function boardOf(file: FolderFile): BoardSummary | undefined {
        return boards.find((board) => board.id === file.id);
    }

    function takesRecipe(dropped: FolderFile, target: FolderFile): boolean {
        const board = boardOf(target);
        if (!recipeOf(dropped) || !board) {
            return false;
        }
        return board.role !== "viewer";
    }

    function addRecipeToBoard(dropped: FolderFile, target: FolderFile) {
        const recipe = recipeOf(dropped);
        const board = boardOf(target);
        if (!recipe || !board) {
            return;
        }
        void send(recipe, recipe.servings, board);
    }

    function isOwnBoard(file: FolderFile): boolean {
        return boardOf(file)?.role === "owner";
    }

    function trashChat(file: FolderFile) {
        const item = chats.find((entry) => entry.id === file.id);
        if (!item) {
            return;
        }
        const index = chats.indexOf(item);

        const undo = () => restoreChat(item, index);

        deleteChat(item.id);
        toast(chat.sidebar.chatDeleted, { action: { label: chat.sidebar.undo, onClick: undo } });
    }

    function trashRecipe(file: FolderFile) {
        const recipe = recipeOf(file);
        if (!recipe) {
            return;
        }
        const index = recipes.indexOf(recipe);

        const undo = () => restoreRecipe(recipe, index);

        removeRecipe(recipe.id);
        toast(chat.sidebar.recipeDeleted, { action: { label: chat.sidebar.undo, onClick: undo } });
    }

    function unhideBoard(id: string) {
        setHiddenBoards((hidden) => hidden.filter((item) => item !== id));
    }

    function trashBoard(file: FolderFile) {
        const id = file.id;
        if (!id) {
            return;
        }
        let decided = false;

        const undo = () => {
            decided = true;
            unhideBoard(id);
        };

        const deleteForGood = async () => {
            if (decided) {
                return;
            }
            decided = true;
            try {
                await deleteBoard(id);
            } catch (error) {
                unhideBoard(id);
                toast.error(rt(boardErrorKey(error)));
            }
        };

        setHiddenBoards((hidden) => [...hidden, id]);
        toast(boardsText.access.delete.deleted, {
            action: { label: chat.sidebar.undo, onClick: undo },
            onAutoClose: deleteForGood,
            onDismiss: deleteForGood,
        });
    }

    function startChat(text: string): boolean {
        if (!pickModel(null, useAPIKeyStore.getState().apiKeys)) {
            toast(chat.models.noKeys, { action: { label: chat.actions.openSettings, onClick: openSettings } });
            return false;
        }

        newChat();
        void sendMessage(text, null, locale);
        router.push("/chat");
        return true;
    }

    async function startBoard(text: string): Promise<boolean> {
        try {
            await createBoard(text);
            return true;
        } catch (error) {
            toast.error(rt(boardErrorKey(error)));
            return false;
        }
    }

    function startRecipe(text: string): boolean {
        const query = new URLSearchParams({ id: NEW_RECIPE_ID, name: text });
        router.push("/recipes?" + query.toString());
        return true;
    }

    function showRecipe(file: FolderFile) {
        if (!file.id) {
            return;
        }
        router.push("/recipes?id=" + file.id);
    }

    return (
        <div>
            <Header glass></Header>
            <section
                className="relative flex w-full flex-col items-center justify-center overflow-hidden bg-background px-6 py-16"
                style={{ minHeight: "100svh" }}
            >
                <GlassDesk>
                    <div className="relative grid grid-cols-1 items-end justify-items-center gap-x-14 gap-y-10 md:grid-cols-2">
                        <GlassFolder
                            label={chat.sidebar.chats}
                            art="none"
                            appearDelay={0}
                            files={shownChats.map(chatFile)}
                            onFileSelect={showChat}
                            onDelete={trashChat}
                            onCreate={startChat}
                            createPlaceholder={chat.input.placeholder}
                            createLabel={chat.actions.send}
                        ></GlassFolder>
                        <GlassFolder
                            label={dashboard.tiles.boards.label}
                            art="none"
                            image={meadow}
                            labelPlacement="top-left"
                            appearDelay={140}
                            files={shownBoards.map(boardFile)}
                            onFileSelect={showBoard}
                            canDelete={isOwnBoard}
                            onDelete={trashBoard}
                            canShare={isOwnBoard}
                            acceptsDrop={takesRecipe}
                            onDrop={addRecipeToBoard}
                            onCreate={startBoard}
                            createPlaceholder={boardsText.folders.namePlaceholder}
                            createLabel={boardsText.folders.createButton}
                        ></GlassFolder>
                        <GlassFolder
                            label={chat.sidebar.recipes}
                            image={breakfast}
                            labelPlacement="top-right"
                            appearDelay={280}
                            files={shownRecipes.map(recipeFile)}
                            onFileSelect={showRecipe}
                            onDelete={trashRecipe}
                            onCreate={startRecipe}
                            createPlaceholder={chat.recipe.rename}
                            createLabel={chat.sidebar.newRecipe}
                        ></GlassFolder>
                        <GlassFolder
                            label={dashboard.tiles.offers.label}
                            art="none"
                            action="none"
                            appearDelay={420}
                            files={OFFERS.map(offerFile)}
                            onFileSelect={showOffers}
                        ></GlassFolder>
                    </div>
                </GlassDesk>
            </section>
            <Footer></Footer>
        </div>
    );
}
