// StateStorage without localStorage, used as fallback
import {StateStorage} from "zustand/middleware";

// TODO: also move createConditionalStorage to here BUT as of rn not worth the headache regarding circular dependencies

export function createMemoryStorage(): StateStorage {

    const memory = new Map<string, string>();

    return {
        getItem: (name) => memory.get(name) ?? null,
        setItem: (name, value) => memory.set(name, value),
        removeItem: (name) => memory.delete(name)
    }
}

