import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChatMessage as ChatMessageBubble } from "@/components/ui/chat-message";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {Banner, BannerAction, BannerActions, BannerTitle} from "@/components/ui/banner";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage } from "@/core/chat/stores/ChatStore";
import { RecipeCard } from "@/core/chat/components/RecipeCard";
import { SuggestionList } from "@/core/chat/components/SuggestionList";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { interpolate } from "@/locales/registry";
import { useUserStore } from "@/user/stores/UserStore";
import {useSettingsStore} from "@/core/settings/stores/SettingsStore";
import {CopyAction, EditAction, RetryAction} from "@/core/chat/components/MessageActions";
import { cn } from "@/lib/utils";
import { typeClass } from "@/lib/type-scale";
import { spring } from "@/lib/springs";

type ChatTurnProps = {
    message: ChatMessage;
    pending: boolean;
    onAsk: (value: string) => void;
    onEdit: (text: string) => void;
    onRetry: (messageId: string) => void;
};

function ThinkingLine() {
    const { t, translations } = useTranslation("chat");
    const lines = translations.chat.thinkingLines;
    const [index, setIndex] = useState(() => Math.floor(Math.random() * lines.length));

    useEffect(() => {
        const timer = setInterval(() => setIndex((current) => (current + 1) % lines.length), 3000);
        return () => clearInterval(timer);
    }, [lines.length]);

    return (
        <div role="status" className={cn(typeClass("subtitle"), "py-2")}>
            <span className="sr-only">{t("chat.thinking")}</span>
            <AnimatePresence mode="wait" initial={false}>
                <motion.span
                    key={index}
                    aria-hidden
                    className="shimmer-text inline-block"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4, transition: spring.moderate.exit }}
                    transition={spring.moderate}
                >
                    {lines[index]}
                </motion.span>
            </AnimatePresence>
        </div>
    );
}

export function ChatTurn({ message, pending, onAsk, onEdit, onRetry }: ChatTurnProps) {
    const { t } = useTranslation("chat");
    const openSettings = useSettingsStore((state) => state.setSettingsDialogOpened);
    const name = useUserStore((state) => state.name);

    if (message.error) {
        return (
            <Banner status="error">
                <BannerTitle>{t("errors." + message.error)}</BannerTitle>
                <BannerActions>
                    {message.error === "badKey" && (
                        <BannerAction variant="primary" onClick={openSettings}>{t("actions.openSettings")}</BannerAction>
                    )}
                    <BannerAction onClick={() => onRetry(message.id)}>{t("actions.retry")}</BannerAction>
                </BannerActions>
            </Banner>
        );
    }

    if (message.role === "user") {
        const userActions = (
            <>
                <CopyAction text={message.text} />
                <EditAction onEdit={() => onEdit(message.text)} />
            </>
        );
        return <ChatMessageBubble from="user" actions={userActions}>{message.text}</ChatMessageBubble>;
    }

    if (message.text === "" && message.building.length === 0) {
        return pending ? <ThinkingLine /> : null;
    }

    const reply = message.reply;
    const text = interpolate(message.text, { name: name ?? "" });
    const assistantActions = pending ? undefined : (
        <>
            <CopyAction text={text} />
            <RetryAction onRetry={() => onRetry(message.id)} />
        </>
    );


    return (
        <ChatMessageBubble from="assistant" actions={assistantActions} className="w-full max-sm:max-w-full [&>div]:self-stretch">
            <div className="flex flex-col gap-3 whitespace-normal">
                {message.text !== "" && (
                    <div className="typeset text-foreground">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
                    </div>
                )}
                {message.building.map((part) => (
                    <Skeleton key={part} className="h-28 w-full rounded-xl" />
                ))}
                {reply?.recipe && <RecipeCard recipe={reply.recipe} messageId={message.id} />}
                {reply?.suggestions && reply.suggestions.length > 0 && (
                    <SuggestionList
                        suggestions={reply.suggestions}
                        onPick={(name) => onAsk(t("suggestions.ask", { name }))}
                    />
                )}
            </div>
        </ChatMessageBubble>
    )
}