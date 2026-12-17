import { LLMModel } from "@/features/llm/types/providers";
import { ChatMessage, selectActiveChat, selectActiveStream, useChatStore } from "@/features/chat/stores/ChatStore";
import { LLMChatMessage } from "@/features/llm/types/llm";
import { hasLoop, readFinalReply, readPartialReply, replyError } from "@/features/chat/utils/parseReply";
import { currentThought } from "@/features/chat/utils/thoughtFilter";
import { errorCode, ProviderConfig, streamReply } from "@/features/llm/llmClient";
import { Locale } from "@/locales/registry";
import { ModelEvent, useModelStatsStore } from "@/features/llm/stores/ModelStatsStore";

const HISTORY_LIMIT = 20;

type TurnRequest = {
    input: string;
    provider: ProviderConfig;
    apiKey: string;
    model: LLMModel;
    locale: Locale;
    systemPrompt: string;
};

function createMessage(role: ChatMessage["role"], text: string, modelId: string | null): ChatMessage {
    return {
        id: crypto.randomUUID(),
        role,
        text,
        reply: null,
        error: null,
        building: [],
        modelId,
        createdAt: Date.now() }
}

function toHistory(messages: ChatMessage[]): LLMChatMessage[] {
    const usable = messages.filter((message) => message.error === null && message.text !== "");
    const recent = usable.slice(-HISTORY_LIMIT);

    if (recent[0]?.role === "assistant") {
        recent.shift();
    }

    return recent.map((message) => {
        if (message.reply) {
            return { role: "assistant", content: JSON.stringify(message.reply) };
        }
        return { role: message.role, content: message.text };
    });
}

export async function runTurn({ input, provider, apiKey, model, locale, systemPrompt }: TurnRequest): Promise<void> {
    const store = useChatStore.getState();

    if (selectActiveStream(store)) {
        return;
    }

    const userMessage = createMessage("user", input, null);
    const earlier = selectActiveChat(store)?.messages ?? [];
    const history = toHistory([...earlier, userMessage]);

    const chatId = store.addMessage(userMessage);

    const replyMessage = createMessage("assistant", "", model.id);
    store.addMessage(replyMessage);

    const controller = new AbortController();
    store.startStream(chatId, controller);

    let raw = "";
    let thought = "";
    let shownThought = "";
    let event: ModelEvent | null = null;
    try {
        const finishReason = await streamReply({
            provider,
            apiKey,
            model,
            messages: history,
            systemPrompt,
            signal: controller.signal,
            onText: (piece) => {
                raw = raw + piece;
                const partial = readPartialReply(raw);

                if (hasLoop(partial.text)) {
                    event = "loop";
                    store.updateMessage(replyMessage.id, { building: [], error: "looped" });
                    controller.abort();
                    return;
                }
                store.updateMessage(replyMessage.id, partial);
            },
            onThinking: (piece) => {
                thought = thought + piece;
                if (!/[.!?\n]/.test(piece)) {
                    return;
                }

                const next = currentThought(thought, locale);
                if (next !== shownThought) {
                    shownThought = next;
                    store.updateMessage(replyMessage.id, { thinking: next });
                }
            }
        });
        const finalReply = readFinalReply(raw);
        const code = replyError(finishReason, finalReply);
        event = code ? "problem" : "clean";
        store.updateMessage(replyMessage.id, { ...finalReply, error: code });

    } catch (error) {
        store.updateMessage(replyMessage.id, { building: [] });

        if (controller.signal.aborted && event === null && readPartialReply(raw).text === "") {
            store.updateMessage(replyMessage.id, { error: "stopped" });
        }

        if (!controller.signal.aborted) {
            const code = errorCode(error);
            store.updateMessage(replyMessage.id, { error: code });

            if (code !== "badKey" && code !== "limit") {
                event = "problem";
            }
        }

    } finally {
        if (event) {
            useModelStatsStore.getState().recordEvent(model, event);
        }
        store.updateMessage(replyMessage.id, { thinking: undefined });
        store.endStream(chatId, controller);
    }
}