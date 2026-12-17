import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChatMessage as ChatMessageBubble } from "@/components/ui/chat-message";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {Banner, BannerAction, BannerActions, BannerTitle} from "@/components/ui/banner";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatErrorCode, ChatMessage, selectActiveChat, useChatStore } from "@/features/chat/stores/ChatStore";
import { useAPIKeyStore } from "@/features/llm/stores/APIKeyStore";
import { LLMModel } from "@/features/llm/types/providers";
import { nextModel } from "@/features/chat/components/ModelSelect";
import { CircleAlert } from "lucide-react";
import { type IconComponentProps } from "@/lib/icon-context";
import { findModel } from "@/features/llm/llmClient";
import { useModelStatsStore } from "@/features/llm/stores/ModelStatsStore";
import { RecipeCard } from "@/features/chat/components/RecipeCard";
import { SuggestionList } from "@/features/chat/components/SuggestionList";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { interpolate } from "@/locales/registry";
import { useUserStore } from "@/features/user/stores/UserStore";
import {useSettingsStore} from "@/features/settings/stores/SettingsStore";
import {CopyAction, EditAction, RetryAction} from "@/features/chat/components/MessageActions";
import { cn } from "@/lib/utils";
import { typeClass } from "@/lib/type-scale";
import { spring } from "@/lib/springs";

type ChatTurnProps = {
    message: ChatMessage;
    pending: boolean;
    onAsk: (value: string) => void;
    onEdit: (text: string) => void;
    onRetry: (messageId: string, modelId?: string) => void;
};

const SWITCH_MODEL_ERRORS: ChatErrorCode[] = ["limit", "empty", "looped"];

// same look as the send button and the model chip, shared by every chat banner
export const BANNER_BUTTON = "[--foreground:var(--surface-2)] [--background:var(--secondary-foreground)] shadow-[0_0_0_1px_var(--border)]";

export function MutedAlertIcon(props: IconComponentProps) {
    return <CircleAlert {...props} className="text-muted-foreground"></CircleAlert>;
}

function useOtherModel(message: ChatMessage): LLMModel | null {
    const apiKeys = useAPIKeyStore((state) => state.apiKeys);
    const scores = useModelStatsStore((state) => state.scores);

    if (!message.error || !message.modelId || !SWITCH_MODEL_ERRORS.includes(message.error)) {
        return null;
    }
    return nextModel(message.modelId, apiKeys, scores);
}

const THOUGHT_INTERVAL = 2000;

function ThinkingLine({ thought = "" }: { thought?: string }) {
    const { t, translations } = useTranslation("chat");
    const lines = translations.chat.thinkingLines;
    const [index, setIndex] = useState(() => Math.floor(Math.random() * lines.length));
    const [shown, setShown] = useState("");
    const latestThought = useRef(thought);

    useEffect(() => {
        latestThought.current = thought;
    }, [thought]);

    useEffect(() => {
        const timer = setInterval(() => setShown(latestThought.current), THOUGHT_INTERVAL);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const timer = setInterval(() => setIndex((current) => (current + 1) % lines.length), 3000);
        return () => clearInterval(timer);
    }, [lines.length]);

    const text = shown !== "" ? shown : lines[index];

    return (
        <div role="status" className={cn(typeClass("subtitle"), "py-2")}>
            <span className="sr-only">{t("chat.thinking")}</span>
            <AnimatePresence mode="wait" initial={false}>
                <motion.span
                    key={text}
                    aria-hidden
                    className="shimmer-text inline-block max-w-full truncate align-top"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4, transition: spring.moderate.exit }}
                    transition={spring.moderate}
                >
                    {text}
                </motion.span>
            </AnimatePresence>
        </div>
    );
}

// gives the answer's model the bonus once, when its recipe is saved or its text copied
function rewardAnswer(messageId: string) {
    const chat = selectActiveChat(useChatStore.getState());
    const message = chat?.messages.find((item) => item.id === messageId);

    if (!message || message.rewarded || !message.modelId) {
        return;
    }

    const model = findModel(message.modelId);
    if (!model) {
        return;
    }

    useModelStatsStore.getState().recordEvent(model, "kept");
    useChatStore.getState().updateMessage(message.id, { rewarded: true });
}

export function ChatTurn({ message, pending, onAsk, onEdit, onRetry }: ChatTurnProps) {
    const { t } = useTranslation("chat");
    const openSettings = useSettingsStore((state) => state.setSettingsDialogOpened);
    const name = useUserStore((state) => state.name);
    const otherModel = useOtherModel(message);

    if (message.error) {
        return (
            <Banner status="error" icon={MutedAlertIcon}>
                <BannerTitle>{t("errors." + message.error)}</BannerTitle>
                <BannerActions>
                    {message.error === "badKey" && (
                        <BannerAction variant="primary" className={BANNER_BUTTON} onClick={openSettings}>{t("actions.openSettings")}</BannerAction>
                    )}
                    {otherModel && (
                        <BannerAction variant="primary" className={BANNER_BUTTON} onClick={() => onRetry(message.id, otherModel.id)}>
                            {t("actions.retryWith", { model: otherModel.label })}
                        </BannerAction>
                    )}
                    <BannerAction variant={otherModel || message.error === "badKey" ? "ghost" : "secondary"} onClick={() => onRetry(message.id)}>
                        {t("actions.retry")}
                    </BannerAction>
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
        return pending ? <ThinkingLine thought={message.thinking}></ThinkingLine> : null;
    }

    const reply = message.reply;
    const text = interpolate(message.text, { name: name ?? "" });
    const modelLabel = message.modelId ? findModel(message.modelId)?.label : undefined;
    const assistantActions = pending ? undefined : (
        <>
            <CopyAction text={text} onCopy={() => rewardAnswer(message.id)}></CopyAction>
            <RetryAction onRetry={() => onRetry(message.id)}></RetryAction>
            {modelLabel && <span className={cn(typeClass("caption"), "px-1 text-muted-foreground")}>{modelLabel}</span>}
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
                {reply?.recipe && <RecipeCard recipe={reply.recipe} messageId={message.id} onSave={() => rewardAnswer(message.id)}></RecipeCard>}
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