import { LLMModel } from "@/core/llm/types/providers";
import { ChatMessage, selectActiveChat, selectActiveStream, useChatStore } from "@/core/chat/stores/ChatStore";
import { LLMChatMessage } from "@/core/llm/types/llm";
import { streamReply } from "@/core/llm/providers/gemini";
import { geminiErrorCode, readFinalReply, readPartialReply } from "@/core/chat/utils/parseReply";

const HISTORY_LIMIT = 20;

type TurnRequest = {
    input: string;
    apiKey: string;
    model: LLMModel;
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

export async function runTurn({ input, apiKey, model, systemPrompt }: TurnRequest): Promise<void> {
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
    try {
        await streamReply({
            apiKey,
            model,
            messages: history,
            systemPrompt,
            signal: controller.signal,
            onText: (piece) => {
                raw = raw + piece;
                store.updateMessage(replyMessage.id, readPartialReply(raw));
            }
        });
        store.updateMessage(replyMessage.id, readFinalReply(raw));

    } catch (error) {
        store.updateMessage(replyMessage.id, { building: [] });

        if (!controller.signal.aborted) {
            store.updateMessage(replyMessage.id, { error: geminiErrorCode(error) });
        }

    } finally {
        store.endStream(chatId, controller);
    }
}