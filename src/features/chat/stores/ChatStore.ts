import {Reply, ReplyPart} from "@/features/chat/chat.schemas";
import {create} from "zustand";
import {createJSONStorage, persist} from "zustand/middleware";
import {createConditionalStorage} from "@/lib/createMemoryStorage";
import {useSettingsStore} from "@/features/settings/stores/SettingsStore";
import {STORAGE_KEYS} from "@/lib/storageKeys";

export type ChatErrorCode = "badKey" | "limit" | "other" | "empty" | "blocked" | "tooLong" | "looped" | "stopped";

export interface ChatMessage {
    id: string;
    role: "user" | "assistant";
    text: string;
    reply: Reply | null;
    error: ChatErrorCode | null;
    modelId: string | null;
    createdAt: number;
    building: ReplyPart[];
    thinking?: string;
    rewarded?: boolean;
}

export interface Chat {
    id: string;
    messages: ChatMessage[];
}

interface ChatStoreState {
    chats: Chat[];
    activeChatId: string | null;
    streams: Record<string, AbortController>;

    addMessage: (message: ChatMessage) => string;
    updateMessage: (id: string, patch: Partial<Omit<ChatMessage, "id">>) => void;

    startStream: (chatId: string, controller: AbortController) => void;
    endStream: (chatId: string, controller: AbortController) => void;

    newChat: () => void;
    openChat: (id: string) => void;
    deleteChat: (id: string) => void;
    restoreChat: (chat: Chat, index: number) => void;

    removeFrom: (id: string) => void;
}

function patchMessage(messages: ChatMessage[], id: string, patch: Partial<ChatMessage>): ChatMessage[] {
    return messages.map((message) => {
        if (message.id !== id) {
            return message;
        }
        return { ...message, ...patch };
    })
}

function settleMessage(message: ChatMessage): ChatMessage {
    return { ...message, building: [] };
}

function messagesBefore(messages: ChatMessage[], id: string): ChatMessage[] {
    const index = messages.findIndex((message) => message.id === id);

    if (index === -1) {
        return messages;
    }
    return messages.slice(0, index);
}

function appendTo(chats: Chat[], chatId: string, message: ChatMessage): Chat[] {
    return chats.map((chat) => {
        if (chat.id !== chatId) {
            return chat;
        }
        return { ...chat, messages: [...chat.messages, message] };
    });
}

function settleChat(chat: Chat): Chat {
    return { ...chat, messages: chat.messages.map(settleMessage) };
}

export function selectActiveChat(state: ChatStoreState): Chat | undefined {
    return state.chats.find((chat) => chat.id === state.activeChatId);
}

export function selectActiveStream(state: ChatStoreState): AbortController | undefined {
    if (state.activeChatId === null) {
        return undefined;
    }
    return state.streams[state.activeChatId];
}

const isAllowedToStoreLocally = () => useSettingsStore.getState().allowLocalStorage;
const chatStorage = createJSONStorage(() => createConditionalStorage(isAllowedToStoreLocally));

export const useChatStore = create<ChatStoreState>()(persist((set, get) => ({
    chats: [],
    activeChatId: null,
    streams: {},

    addMessage: (message) => {
        const { chats, activeChatId } = get();

        if (activeChatId === null) {
            const chat = { id: crypto.randomUUID(), messages: [message] };
            set({ chats: [chat, ...chats], activeChatId: chat.id });
            return chat.id;
        }
        set({ chats: appendTo(chats, activeChatId, message) });
        return activeChatId;
    },
    updateMessage: (id, patch) => {
        const chats = get().chats.map((chat) => ({ ...chat, messages: patchMessage(chat.messages, id, patch) }));
        set({ chats });
    },
    startStream: (chatId, controller) => {
        set({ streams: { ...get().streams, [chatId]: controller } });
    },
    endStream: (chatId, controller) => {
        if (get().streams[chatId] !== controller) {
            return;
        }
        const streams = { ...get().streams };
        delete streams[chatId];
        set({ streams });
    },
    newChat: () => {
        set({ activeChatId: null });
    },
    openChat: (id) => {
        set({ activeChatId: id });
    },
    deleteChat: (id) => {
        get().streams[id]?.abort();

        if (get().activeChatId === id) {
            get().newChat();
        }
        set({ chats: get().chats.filter((chat) => chat.id !== id) })
    },
    restoreChat: (chat, index) => {
        set({ chats: get().chats.toSpliced(index, 0, settleChat(chat)) });
    },
    removeFrom: (id) => {
        const chats = get().chats.map((chat) => ({ ...chat, messages: messagesBefore(chat.messages, id) }));
        set({ chats });
    }
}), {
    name: STORAGE_KEYS.chat,
    storage: chatStorage,
    partialize: (state) => ({ chats: state.chats.map(settleChat), activeChatId: state.activeChatId }),
    skipHydration: true
}));