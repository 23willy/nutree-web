"use client";

import { Header } from "@/components/nav/Header";
import { MessageScroller, MessageScrollerContent, MessageScrollerItem } from "@/components/ui/message-scroller";
import { AnimatePresence, motion } from "motion/react";
import { spring } from "@/lib/springs";
import { useLocale, useTranslation } from "@/features/settings/hooks/useTranslation";
import { selectActiveChat, selectActiveStream, useChatStore } from "@/features/chat/stores/ChatStore";
import { useRecipeStore } from "@/features/recipe/stores/RecipeStore";
import { useModelStatsStore } from "@/features/llm/stores/ModelStatsStore";
import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject, type UIEvent } from "react";
import { pickModel, sendMessage } from "@/features/chat/actions/sendMessage";
import { useAPIKeyStore } from "@/features/llm/stores/APIKeyStore";
import Link from "next/link";
import { BANNER_BUTTON, ChatTurn, MutedAlertIcon } from "@/features/chat/components/ChatTurn";
import { Banner, BannerAction, BannerActions, BannerTitle } from "@/components/ui/banner";
import InputMessage, { QueuedMessage } from "@/components/ui/input-message";
import { ModelSelect } from "@/features/chat/components/ModelSelect";
import { useSettingsStore } from "@/features/settings/stores/SettingsStore";
import { BarMenu, CommandMenu, ROW_NOTE } from "@/features/chat/components/CommandMenu";
import { COMMANDS, CommandName, matchCommands, readCommand } from "@/features/chat/commands";
import {SidebarInset, SidebarProvider} from "@/components/ui/sidebar";
import { ChatSidebar, ChatSidebarTrigger } from "@/features/chat/components/ChatSidebar";
import { useMounted } from "@/hooks/useMounted";
import { useGreeting } from "@/features/user/hooks/useGreeting";
import { cn } from "@/lib/utils";
import { typeClass } from "@/lib/type-scale";
import { Command, Info, UserCheck, UserRoundX } from "lucide-react";
import { DropdownSeparator } from "@/components/ui/dropdown";
import { MenuItem } from "@/components/ui/menu-item";
import { Button } from "@/components/ui/fluid-button";

const SEND_BUTTON = "[&_div.shrink-0>button]:[--foreground:var(--surface-2)] [&_div.shrink-0>button]:[--background:var(--secondary-foreground)] [&_div.shrink-0>button]:shadow-[0_0_0_1px_var(--border)] [&_div.shrink-0>button]:disabled:opacity-100";

const CHIP_IN = {
    hidden: { opacity: 0, y: 4, filter: "blur(4px)" },
    shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: spring.fast }
};

function ProfileSelect({ modelId }: { modelId: string | null }) {
    const { t } = useTranslation("chat");
    const { translations } = useTranslation("settings");

    const on = useSettingsStore((state) => state.allowPersonalizedAnswers);
    const setOn = useSettingsStore((state) => state.setAllowPersonalizedAnswers);
    const apiKeys = useAPIKeyStore((state) => state.apiKeys);
    const provider = pickModel(modelId, apiKeys)?.provider.label;

    const chip = (
        <Button variant="tertiary" size="icon-compact" aria-label={translations.privacy.personalizedAnswers.title}>
            {on ? <UserCheck></UserCheck> : <UserRoundX></UserRoundX>}
        </Button>
    );

    return (
        <BarMenu chip={chip} checkedIndex={on ? 0 : 1}>
            {provider && (
                <>
                    <div className={cn(typeClass("caption"), "flex items-center gap-1.5 px-1.5 py-1 text-muted-foreground")}>
                        <span>{t("profile.sharesWith", { provider: provider })}</span>
                        <Link href="/privacy#data-ai" aria-label={t("profile.details")} title={t("profile.details")} className="grid size-5 place-items-center rounded-md transition-colors duration-80 hover:bg-hover hover:text-foreground">
                            <Info size={14}></Info>
                        </Link>
                    </div>
                    <DropdownSeparator></DropdownSeparator>
                </>
            )}
            <MenuItem index={0} icon={UserCheck} label={t("profile.on")} checked={on} onSelect={() => setOn(true)}></MenuItem>
            <MenuItem index={1} icon={UserRoundX} label={t("profile.off")} checked={!on} onSelect={() => setOn(false)}></MenuItem>
        </BarMenu>
    );
}

// after a pick the select gives focus back to its chip, this passes it on to the text box
function CommandSelect({ onPick, onDone }: { onPick: (name: CommandName) => void; onDone: () => void }) {
    const { t } = useTranslation("chat");
    const picked = useRef(false);

    function pick(name: CommandName) {
        picked.current = true;
        onPick(name);
    }

    function handleFocus() {
        if (picked.current) {
            picked.current = false;
            onDone();
        }
    }

    const chip = (
        <Button variant="tertiary" size="icon-compact" aria-label={t("actions.commands")} onFocus={handleFocus}>
            <Command></Command>
        </Button>
    );

    return (
        <BarMenu chip={chip}>
            {COMMANDS.map((name, index) => (
                <MenuItem
                    key={name}
                    index={index}
                    label={"/" + name}
                    onSelect={() => pick(name)}
                    data-note={t("commands." + name + ".label")}
                    className={ROW_NOTE}
                ></MenuItem>
            ))}
        </BarMenu>
    );
}

function useHeight(ref: RefObject<HTMLElement | null>): number {
    const [height, setHeight] = useState(0);

    useLayoutEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }
        const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
        observer.observe(element);
        return () => observer.disconnect();
    }, [ref]);

    return height;
}

function EmptyChat({ name }: { name: string }) {
    const { t } = useTranslation("chat");
    const greeting = useGreeting(name);

    return (
        <div className="typeset flex min-h-0 flex-1 flex-col items-center justify-center px-4 text-center">
            <h1 className={cn(greeting === null && "invisible")}>{greeting ?? "\u00a0"}</h1>
            <p>{t("emptyState.subtitle")}</p>
            <p className={cn(typeClass("caption"), "not-typeset mt-4 max-w-sm text-muted-foreground")}>{t("emptyState.disclaimer")}</p>
        </div>
    );
}

export function ChatShell({ children }: { children: ReactNode }) {
    useLayoutEffect(() => {
        void useChatStore.persist.rehydrate();
        void useRecipeStore.persist.rehydrate();
        void useModelStatsStore.persist.rehydrate();
    }, []);

    return (
        <div className="relative flex h-dvh flex-col">
            <div className="absolute inset-x-0 top-0 z-40">
                <Header glass></Header>
            </div>
            <SidebarProvider persist={false} className="min-h-0 flex-1">
                <ChatSidebar></ChatSidebar>
                <SidebarInset>
                    <ChatSidebarTrigger />
                    {children}
                </SidebarInset>
            </SidebarProvider>
        </div>
    );
}

export function ChatView({ name }: { name: string }) {
    const { t } = useTranslation("chat");
    const locale = useLocale();
    const mounted = useMounted();

    const openSettings = useSettingsStore((state) => state.setSettingsDialogOpened);

    const chat = useChatStore(selectActiveChat);
    const messages = chat?.messages ?? [];
    const controller = useChatStore(selectActiveStream);

    const removeFrom = useChatStore((state) => state.removeFrom);

    const [draft, setDraft] = useState("");
    const [slashClosed, setSlashClosed] = useState(false);
    const [modelId, setModelId] = useState<string | null>(null);
    const [missingKey, setMissingKey] = useState(false);
    const [queue, setQueue] = useState<QueuedMessage[]>([]);

    const [scrolledUpChatId, setScrolledUpChatId] = useState<string | null>(null);

    const composerRef = useRef<HTMLDivElement>(null);
    const composerHeight = useHeight(composerRef);

    const streaming = controller !== undefined;
    const showEmpty = mounted && messages.length === 0;
    const showMessages = mounted && messages.length > 0;
    const composerGlass = chat !== undefined && scrolledUpChatId === chat.id;
    const lastId = messages.at(-1)?.id;
    const history = messages.filter((message) => message.role === "user").map((message) => message.text);

    function send(value: string) {
        void sendWith(value, modelId);
    }

    // swaps only the command word, so text after it stays
    function pickCommand(name: string) {
        const rest = draft.startsWith("/") ? draft.replace(/^\/\S*\s*/, "") : draft;
        changeDraft("/" + name + " " + rest);
    }

    function changeDraft(value: string) {
        setDraft(value);
        setSlashClosed(false);
    }

    // pressing a chip closes the "/" list
    function closeOtherMenus(event: PointerEvent<HTMLDivElement>) {
        const chip = (event.target as HTMLElement).closest("button[aria-haspopup=menu]");
        if (!chip) {
            return;
        }

        if (matchCommands(draft).length > 0) {
            setSlashClosed(true);
        }
    }

    function focusComposer() {
        composerRef.current?.querySelector("textarea")?.focus();
    }

    async function sendWith(value: string, model: string | null) {
        setDraft("");
        setMissingKey(false);

        const command = readCommand(value);
        const prompt = command ? t("commands." + command.name + ".prompt", { input: command.input }) : value;
        const sent = await sendMessage(prompt, model, locale);

        if (!sent) {
            setDraft(value);
            setMissingKey(true);
        }

    }

    function trackScroll(event: UIEvent<HTMLElement>) {
        const viewport = event.target as HTMLElement;
        const scrolledUp = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight > 24;
        setScrolledUpChatId(scrolledUp && chat ? chat.id : null);
    }

    function retry(messageId: string, otherModelId?: string) {
        const index = messages.findIndex((message) => message.id === messageId);
        const input = messages.slice(0, index).findLast((message) => message.role === "user");

        if (!input || streaming) {
            return;
        }
        removeFrom(input.id);

        if (otherModelId) {
            setModelId(otherModelId);
            void sendWith(input.text, otherModelId);
            return;
        }
        send(input.text);
    }

    return (
        <>
            {showEmpty && (
                <div className="flex min-h-0 flex-1 flex-col" style={{ paddingBottom: composerHeight }}>
                    <EmptyChat name={name}></EmptyChat>
                </div>
            )}
            {showMessages && (
                <MessageScroller key={chat?.id} onScrollCapture={trackScroll} className="min-h-0 flex-1" viewportClassName="focus-visible:ring-0 [scrollbar-gutter:stable_both-edges]" label={t("chat.botName")}>
                    <MessageScrollerContent className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pt-24 pb-6">
                        <AnimatePresence initial={false}>
                            {messages.map((message) => (
                                <MessageScrollerItem key={message.id} anchor={message.role === "user"}>
                                    <ChatTurn
                                        message={message}
                                        pending={streaming && message.id === lastId}
                                        onAsk={send}
                                        onEdit={setDraft}
                                        onRetry={retry}
                                    ></ChatTurn>
                                </MessageScrollerItem>
                            ))}
                        </AnimatePresence>
                        <div aria-hidden style={{ height: composerHeight }} />
                    </MessageScrollerContent>
                </MessageScroller>
            )}
            <div ref={composerRef} onPointerDownCapture={closeOtherMenus} className="pointer-events-none absolute inset-x-0 bottom-0 z-20 mx-auto flex w-full max-w-200 flex-col gap-2 px-4 pb-4 *:pointer-events-auto">
                {missingKey && (
                    <Banner status="error" icon={MutedAlertIcon}>
                        <BannerTitle>{t("models.noKeys")}</BannerTitle>
                        <BannerActions>
                            <BannerAction variant="primary" className={BANNER_BUTTON} onClick={openSettings}>{t("actions.openSettings")}</BannerAction>
                        </BannerActions>
                    </Banner>
                )}
                <CommandMenu draft={slashClosed ? "" : draft} onPick={pickCommand}>
                    <InputMessage
                        value={draft}
                        onValueChange={changeDraft}
                        onSend={send}
                        placeholder={t("input.placeholder")}
                        sendLabel={t("actions.send")}
                        status={streaming ? "streaming" : "idle"}
                        onStop={() => controller?.abort()}
                        queue={queue}
                        onQueueChange={setQueue}
                        history={history}
                        data-chat-bar
                        leftSlot={
                            mounted && (
                                <motion.div className="flex items-center gap-1.5" variants={CHIP_IN} initial="hidden" animate="shown">
                                    <ModelSelect modelId={modelId} onChange={setModelId}></ModelSelect>
                                    <ProfileSelect modelId={modelId}></ProfileSelect>
                                    <CommandSelect onPick={pickCommand} onDone={focusComposer}></CommandSelect>
                                </motion.div>
                            )
                        }
                        className={cn("transition-[box-shadow,color,background-color,backdrop-filter] duration-240", SEND_BUTTON, composerGlass && "bg-surface-2/70 backdrop-blur-xl")}
                    ></InputMessage>
                </CommandMenu>
            </div>
        </>
    )
}