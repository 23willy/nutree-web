"use client";

import { Header } from "@/components/nav/Header";
import { MessageScroller, MessageScrollerContent, MessageScrollerItem } from "@/components/ui/message-scroller";
import { AnimatePresence } from "motion/react";
import { useLocale, useTranslation } from "@/features/settings/hooks/useTranslation";
import { selectActiveChat, selectActiveStream, useChatStore } from "@/features/chat/stores/ChatStore";
import { useRecipeStore } from "@/features/recipe/stores/RecipeStore";
import { useModelStatsStore } from "@/features/llm/stores/ModelStatsStore";
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject, type UIEvent } from "react";
import { sendMessage } from "@/features/chat/actions/sendMessage";
import { ChatTurn } from "@/features/chat/components/ChatTurn";
import { Banner, BannerAction, BannerActions, BannerTitle } from "@/components/ui/banner";
import InputMessage from "@/components/ui/input-message";
import { ModelSelect } from "@/features/chat/components/ModelSelect";
import { useSettingsStore } from "@/features/settings/stores/SettingsStore";
import { CommandMenu } from "@/features/chat/components/CommandMenu";
import { readCommand } from "@/features/chat/commands";
import {SidebarInset, SidebarProvider} from "@/components/ui/sidebar";
import { ChatSidebar, ChatSidebarTrigger } from "@/features/chat/components/ChatSidebar";
import { useMounted } from "@/hooks/useMounted";
import { cn } from "@/lib/utils";
import { typeClass } from "@/lib/type-scale";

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

function EmptyChat() {
    const { t } = useTranslation("chat");

    return (
        <div className="typeset flex min-h-0 flex-1 flex-col items-center justify-center px-4 text-center">
            <h1>{t("emptyState.heading")}</h1>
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

export function ChatView() {
    const { t } = useTranslation("chat");
    const locale = useLocale();
    const mounted = useMounted();

    const openSettings = useSettingsStore((state) => state.setSettingsDialogOpened);

    const chat = useChatStore(selectActiveChat);
    const messages = chat?.messages ?? [];
    const controller = useChatStore(selectActiveStream);

    const removeFrom = useChatStore((state) => state.removeFrom);

    const [draft, setDraft] = useState("");
    const [modelId, setModelId] = useState<string | null>(null);
    const [missingKey, setMissingKey] = useState(false);

    const [scrolledUpChatId, setScrolledUpChatId] = useState<string | null>(null);

    const composerRef = useRef<HTMLDivElement>(null);
    const composerHeight = useHeight(composerRef);

    const streaming = controller !== undefined;
    const showEmpty = mounted && messages.length === 0;
    const showMessages = mounted && messages.length > 0;
    const composerGlass = chat !== undefined && scrolledUpChatId === chat.id;
    const lastId = messages.at(-1)?.id;
    const history = messages.filter((message) => message.role === "user").map((message) => message.text);

    async function send(value: string) {
        setDraft("");
        setMissingKey(false);

        const command = readCommand(value);
        const prompt = command ? t("commands." + command.name + ".prompt", { input: command.input }) : value;
        const sent = await sendMessage(prompt, modelId, locale);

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

    function retry(messageId: string) {
        const index = messages.findIndex((message) => message.id === messageId);
        const input = messages.slice(0, index).findLast((message) => message.role === "user");

        if (!input || streaming) {
            return;
        }
        removeFrom(input.id);
        void send(input.text);
    }

    return (
        <>
            {showEmpty && (
                <div className="flex min-h-0 flex-1 flex-col" style={{ paddingBottom: composerHeight }}>
                    <EmptyChat />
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
            <div ref={composerRef} className="pointer-events-none absolute inset-x-0 bottom-0 z-20 mx-auto flex w-full max-w-200 flex-col gap-2 px-4 pb-4 *:pointer-events-auto">
                {missingKey && (
                    <Banner status="warning">
                        <BannerTitle>{t("models.noKeys")}</BannerTitle>
                        <BannerActions>
                            <BannerAction variant="primary" onClick={openSettings}>{t("actions.openSettings")}</BannerAction>
                        </BannerActions>
                    </Banner>
                )}
                <CommandMenu draft={draft} onPick={(name) => setDraft("/" + name + " ")}>
                    <InputMessage
                        value={draft}
                        onValueChange={setDraft}
                        onSend={send}
                        placeholder={t("input.placeholder")}
                        sendLabel={t("actions.send")}
                        status={streaming ? "streaming" : "idle"}
                        onStop={() => controller?.abort()}
                        history={history}
                        leftSlot={<ModelSelect modelId={modelId} onChange={setModelId}></ModelSelect>}
                        className={cn("transition-[box-shadow,color,background-color,backdrop-filter] duration-240", composerGlass && "bg-surface-2/70 backdrop-blur-xl")}
                    ></InputMessage>
                </CommandMenu>
            </div>
        </>
    )
}