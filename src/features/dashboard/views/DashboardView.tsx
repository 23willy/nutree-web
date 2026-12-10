"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, ViewTransition } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Copy, FolderInput, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

import { useRouter } from "next/navigation";

import GlassFolder, { DeskCard, GlassDesk, folderWidthFor, type FolderFile } from "@/components/glass-folder-cards";
import { Button } from "@/components/ui/fluid-button";
import { Input } from "@/components/ui/input";
import { Footer } from "@/components/nav/Footer";
import { Header } from "@/components/nav/Header";
import { useMounted } from "@/hooks/useMounted";
import { fontWeights } from "@/lib/font-weight";
import { typeClass } from "@/lib/type-scale";
import { boardErrorKey, createBoard, deleteBoard, useBoards } from "@/features/board/hooks/useBoards";
import { pickModel, sendMessage } from "@/features/chat/actions/sendMessage";
import { useAPIKeyStore } from "@/features/llm/stores/APIKeyStore";
import { useSettingsStore } from "@/features/settings/stores/SettingsStore";
import { AssignableRole, BoardSummary } from "@/features/board/types";
import { inviteSchema, roleSchema } from "@/features/board/board.schemas";
import { inviteMember } from "@/features/board/hooks/useMembers";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { chatTitle } from "@/features/chat/components/ChatSidebar";
import { Chat, useChatStore } from "@/features/chat/stores/ChatStore";
import { SEARCH_FROM, useBoardTargets, useSendToBoard } from "@/features/recipe/components/AddToBoardMenu";
import { useRecipeText } from "@/features/recipe/components/RecipeDetails";
import { NEW_RECIPE_ID, Recipe, useRecipeStore } from "@/features/recipe/stores/RecipeStore";
import { flattenOffers, type FlatOffer } from "@/features/offer/offers";
import { SUPERMARKET_BRANDS } from "@/features/map/types/supermarket";
import offersData from "@/features/offer/offers.json";
import { useLocale, useTranslation } from "@/features/settings/hooks/useTranslation";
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


const HEADER_HEIGHT = 56;
const DESK_PADDING = 64;
const GREETING_SPACE = 62;
const ROW_GAP = 24;
const FOLDER_MIN = 260;
const FOLDER_MAX = 340;
const TWO_COLUMNS_FROM = 768;

function subscribeToResize(onChange: () => void): () => void {
    window.addEventListener("resize", onChange);
    return () => window.removeEventListener("resize", onChange);
}

// returns the folder width that fits two rows of folders on the screen
function fittedFolderWidth(): number {
    if (window.innerWidth < TWO_COLUMNS_FROM) {
        return FOLDER_MAX;
    }
    const rowHeight = (window.innerHeight - HEADER_HEIGHT - DESK_PADDING - GREETING_SPACE - ROW_GAP) / 2;
    return Math.round(Math.min(FOLDER_MAX, Math.max(FOLDER_MIN, folderWidthFor(rowHeight))));
}

function useFolderWidth(): number {
    return useSyncExternalStore(subscribeToResize, fittedFolderWidth, () => FOLDER_MAX);
}

// returns a function that runs the given one only the first time it is called
function once(action: () => void): () => void {
    let done = false;

    return () => {
        if (done) {
            return;
        }
        done = true;
        action();
    };
}

// returns the greeting key for the given hour of the day
function partOfDay(hour: number): "morning" | "afternoon" | "evening" {
    if (hour >= 5 && hour < 12) {
        return "morning";
    }
    if (hour >= 12 && hour < 18) {
        return "afternoon";
    }
    return "evening";
}

// the greeting above the desk: a time-of-day hello with the first name, and today's date
function DeskGreeting({ name }: { name: string }) {
    const { t } = useTranslation("dashboard");
    const locale = useLocale();
    const mounted = useMounted();
    const firstName = name.trim().split(/\s+/)[0];

    if (!mounted) {
        return <div className="mb-2 h-[54px]"></div>;
    }

    const now = new Date();
    let greeting = t("greeting." + partOfDay(now.getHours()));
    if (firstName) {
        greeting = t("greeting.named", { greeting, name: firstName });
    }
    const date = new Intl.DateTimeFormat(LOCALE_META[locale].tag, { weekday: "long", day: "numeric", month: "long" }).format(now);

    return (
        <div className="mb-2 flex h-[54px] flex-col items-center gap-1 text-center">
            <ViewTransition name="desk-greeting" share="desk-greeting" default="none">
                <h1 className={typeClass("display")} style={{ fontVariationSettings: fontWeights.semibold }}>
                    {greeting}
                </h1>
            </ViewTransition>
            <p className="font-mono text-xs tracking-[.03em] text-muted-foreground">{date}</p>
        </div>
    );
}

const COPIED_CLOSE_MS = 900;
const RECIPE_SHARE_TOAST = "recipe-share";
const BOARD_INVITE_TOAST = "board-invite";
const RECIPE_SHARE_MS = 10000;
const SHARE_ROW =
    "flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-sm outline-none hover:bg-hover focus-visible:bg-hover disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

type RecipeShareToastProps = {
    toastId: string | number;
    recipe: Recipe;
};

// the toast after a recipe flew off as a paper plane: copy it as text, or pick a board to add it to
function RecipeShareToast({ toastId, recipe }: RecipeShareToastProps) {
    const { t } = useTranslation("chat");
    const cardText = useTranslation("dashboard").translations.card;
    const closeLabel = cardText.close;
    const backLabel = useTranslation("common").translations.stepper.back;
    const recipeText = useRecipeText();
    const { sending, send } = useSendToBoard();
    const [picking, setPicking] = useState(false);
    const [copied, setCopied] = useState(false);
    const [query, setQuery] = useState("");
    const { targets, shown } = useBoardTargets(query);

    function close() {
        toast.dismiss(toastId);
    }

    async function copy() {
        try {
            await navigator.clipboard.writeText(recipeText(recipe, recipe.servings));
            setCopied(true);
            setTimeout(close, COPIED_CLOSE_MS);
        } catch {
            setCopied(false);
        }
    }

    function pickBoard() {
        setPicking(true);
        toast.custom((id) => <RecipeShareToast toastId={id} recipe={recipe}></RecipeShareToast>, { id: toastId, duration: Infinity });
    }

    async function addTo(board: BoardSummary) {
        close();
        await send(recipe, recipe.servings, board);
    }

    let copyLabel = t("actions.copy");
    if (copied) {
        copyLabel = t("actions.copied");
    }

    return (
        <div className="flex min-w-0 flex-1 flex-col">
            <div className="gf-desk-card-head">
                <span className="gf-desk-card-title">{cardText.share + " " + recipe.name}</span>
                <button type="button" className="gf-desk-card-close" aria-label={closeLabel} onClick={close}>
                    <X></X>
                </button>
            </div>
            {!picking && (
                <div className="-mx-2 flex flex-col">
                    <button type="button" className={SHARE_ROW} onClick={copy}>
                        <Copy></Copy>
                        {copyLabel}
                    </button>
                    <button type="button" className={SHARE_ROW} onClick={pickBoard}>
                        <FolderInput></FolderInput>
                        <span className="flex-1">{t("recipe.addToBoard")}</span>
                        <ChevronRight></ChevronRight>
                    </button>
                </div>
            )}
            {picking && (
                <div className="-mx-2 flex flex-col">
                    <button type="button" className={SHARE_ROW} onClick={() => setPicking(false)}>
                        <ChevronLeft></ChevronLeft>
                        {backLabel}
                    </button>
                    {targets.length >= SEARCH_FROM && (
                        <Input
                            autoFocus
                            value={query}
                            placeholder={t("recipe.searchBoards")}
                            aria-label={t("recipe.searchBoards")}
                            onChange={(event) => setQuery(event.target.value)}
                            className="mx-2 my-1 h-8 w-auto text-sm"
                        ></Input>
                    )}
                    {targets.length === 0 && <p className="flex h-8 items-center px-2 text-sm text-muted-foreground">{t("recipe.noBoards")}</p>}
                    {targets.length > 0 && shown.length === 0 && (
                        <p className="flex h-8 items-center px-2 text-sm text-muted-foreground">{t("recipe.noBoardsFound")}</p>
                    )}
                    <div className="flex max-h-56 flex-col overflow-y-auto">
                        {shown.map((board) => (
                            <button key={board.id} type="button" disabled={sending} onClick={() => addTo(board)} className={SHARE_ROW}>
                                <span className="truncate">{board.title}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

const LOADING_SHOW_AFTER_MS = 300;
const LOADING_MIN_MS = 400;

// returns whether to show a loading state: only after a short wait, then for a minimum time, so fast requests don't flicker
function useShownLoading(loading: boolean): boolean {
    const [shown, setShown] = useState(false);
    const shownAtRef = useRef(0);

    useEffect(() => {
        if (loading) {
            const timer = window.setTimeout(() => {
                shownAtRef.current = Date.now();
                setShown(true);
            }, LOADING_SHOW_AFTER_MS);
            return () => window.clearTimeout(timer);
        }
        const left = LOADING_MIN_MS - (Date.now() - shownAtRef.current);
        const timer = window.setTimeout(() => setShown(false), Math.max(0, left));
        return () => window.clearTimeout(timer);
    }, [loading]);

    return shown;
}

type LoadingButtonProps = React.ComponentProps<typeof Button> & {
    loading: boolean;
};

// a button whose label crossfades into a spinner while loading, keeping its width
function LoadingButton({ loading, children, onClick, ...props }: LoadingButtonProps) {
    const shown = useShownLoading(loading);

    function blockWhileLoading(event: React.MouseEvent<HTMLButtonElement>) {
        if (loading) {
            event.preventDefault();
            return;
        }
        onClick?.(event);
    }

    return (
        <Button {...props} aria-busy={loading} onClick={blockWhileLoading}>
            <span className="grid place-items-center">
                <span className={cn("col-start-1 row-start-1 transition-[opacity,filter] duration-200 ease-out", shown && "opacity-0 blur-[2px]")}>{children}</span>
                <Loader2 aria-hidden="true" className={cn("col-start-1 row-start-1 size-3.5 animate-spin transition-opacity duration-200 ease-out", !shown && "opacity-0")}></Loader2>
            </span>
        </Button>
    );
}

type BoardInviteCardProps = {
    board: BoardSummary;
    onClose: () => void;
};

// the card after a board flew off as a paper plane: invite someone by email as viewer or editor
function BoardInviteCard({ board, onClose }: BoardInviteCardProps) {
    const { t } = useTranslation("boards");
    const { rt } = useTranslation("feedback");
    const cardText = useTranslation("dashboard").translations.card;
    const closeLabel = cardText.close;
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<AssignableRole>("viewer");

    function pickRole(value: string) {
        const parsed = roleSchema.safeParse(value);
        if (parsed.success) {
            setRole(parsed.data);
        }
    }
    const [sending, setSending] = useState(false);

    async function invite(event: React.FormEvent) {
        event.preventDefault();

        const parsed = inviteSchema.safeParse({ email, role });
        if (!parsed.success) {
            toast.error(rt("board.invalid"));
            return;
        }

        setSending(true);
        try {
            const { invite, mailSent } = await inviteMember(board.id, parsed.data.email, parsed.data.role);
            if (mailSent) {
                toast.success(t("access.invite.success", { email: invite.email }));
            } else {
                toast.warning(t("access.invite.mailFailed", { email: invite.email }));
            }
            onClose();
        } catch (error) {
            toast.error(rt(boardErrorKey(error)));
        } finally {
            setSending(false);
        }
    }

    return (
        <DeskCard label={cardText.invite} title={board.title} closeLabel={closeLabel} onClose={onClose}>
            <form noValidate onSubmit={invite} className="flex flex-col gap-2">
                <p className="text-xs text-muted-foreground">{t("access.invite.description")}</p>
                <Input
                    autoFocus
                    type="email"
                    autoComplete="off"
                    value={email}
                    placeholder={t("access.invite.placeholder")}
                    aria-label={t("access.invite.placeholder")}
                    disabled={sending}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-8 text-sm"
                ></Input>
                <div className="flex items-center gap-2">
                    <RadioGroup value={role} onValueChange={pickRole} disabled={sending} aria-label={t("access.roleLabel")} className="flex gap-4">
                        <div className="flex items-center gap-1.5">
                            <RadioGroupItem value="viewer" id={"invite-viewer-" + board.id}></RadioGroupItem>
                            <Label htmlFor={"invite-viewer-" + board.id} className="cursor-pointer text-sm font-normal">
                                {t("access.roles.viewer")}
                            </Label>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <RadioGroupItem value="editor" id={"invite-editor-" + board.id}></RadioGroupItem>
                            <Label htmlFor={"invite-editor-" + board.id} className="cursor-pointer text-sm font-normal">
                                {t("access.roles.editor")}
                            </Label>
                        </div>
                    </RadioGroup>
                    <LoadingButton type="submit" size="compact" className="ml-auto" loading={sending} disabled={!email.trim()}>
                        {t("access.invite.submit")}
                    </LoadingButton>
                </div>
            </form>
        </DeskCard>
    );
}

export function DashboardView({ name }: { name: string }) {
    const dashboard = useTranslation("dashboard").translations;
    const chat = useTranslation("chat").translations;
    const boardsText = useTranslation("boards").translations;
    const { rt } = useTranslation("feedback");
    const router = useRouter();
    const locale = useLocale();
    const folderWidth = useFolderWidth();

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
    const recipeRespawnRef = useRef<() => void>(() => {});
    const boardRespawnRef = useRef<() => void>(() => {});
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

    function isSavedRecipe(file: FolderFile): boolean {
        return recipeOf(file) !== undefined;
    }

    function shareRecipe(file: FolderFile, respawn: () => void) {
        const recipe = recipeOf(file);
        if (!recipe) {
            respawn();
            return;
        }

        recipeRespawnRef.current();
        recipeRespawnRef.current = once(respawn);
        const done = () => recipeRespawnRef.current();

        toast.custom((id) => <RecipeShareToast toastId={id} recipe={recipe}></RecipeShareToast>, {
            id: RECIPE_SHARE_TOAST,
            className: "gf-desk-toast",
            duration: RECIPE_SHARE_MS,
            onDismiss: done,
            onAutoClose: done,
        });
    }

    function shareBoard(file: FolderFile, respawn: () => void) {
        const board = boardOf(file);
        if (!board) {
            respawn();
            return;
        }

        boardRespawnRef.current();
        boardRespawnRef.current = once(respawn);
        const done = () => boardRespawnRef.current();

        toast.custom((id) => <BoardInviteCard board={board} onClose={() => toast.dismiss(id)}></BoardInviteCard>, {
            id: BOARD_INVITE_TOAST,
            className: "gf-desk-toast",
            duration: Infinity,
            onDismiss: done,
        });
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
                className="relative flex w-full flex-col items-center justify-center overflow-x-clip bg-background px-6 py-8"
                style={{ minHeight: "calc(100svh - " + HEADER_HEIGHT + "px)" }}
            >
                <DeskGreeting name={name}></DeskGreeting>
                <GlassDesk>
                    <div className="relative z-[1] grid grid-cols-1 items-end justify-items-center gap-x-14 gap-y-6 md:grid-cols-2">
                        <GlassFolder
                            label={chat.sidebar.chats}
                            art="none"
                            appearDelay={0}
                            width={folderWidth}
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
                            width={folderWidth}
                            files={shownBoards.map(boardFile)}
                            onFileSelect={showBoard}
                            canDelete={isOwnBoard}
                            onDelete={trashBoard}
                            canShare={isOwnBoard}
                            onShare={shareBoard}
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
                            width={folderWidth}
                            files={shownRecipes.map(recipeFile)}
                            onFileSelect={showRecipe}
                            onDelete={trashRecipe}
                            canShare={isSavedRecipe}
                            onShare={shareRecipe}
                            onCreate={startRecipe}
                            createPlaceholder={chat.recipe.rename}
                            createLabel={chat.sidebar.newRecipe}
                        ></GlassFolder>
                        <GlassFolder
                            label={dashboard.tiles.offers.label}
                            art="none"
                            action="none"
                            appearDelay={420}
                            width={folderWidth}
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
