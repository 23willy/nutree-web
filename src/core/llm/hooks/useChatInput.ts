"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useShallow } from "zustand/react/shallow";

import { commands, resolveCommand } from "@/core/llm/commands";
import type { NutritionChatState } from "@/core/llm/hooks/useNutritionChat";
import { useAutoResizeTextarea } from "@/hooks/useAutoResizeTextarea";
import { useUserStore, type UserProfile } from "@/user/stores/UserStore";

// Only non-hidden commands are rendered in the palette and the empty-state chips.
// Keyboard navigation and selection must index this same list — indexing the full
// `commands` array made ArrowDown reach hidden /export (highlighting nothing) and
// Enter insert it into the input.
export const visibleCommands = commands.filter((c) => !c.hidden);

export function useChatInput(sendMessage: NutritionChatState["sendMessage"]) {
    const [value, setValue] = useState("");
    const [activeSuggestion, setActiveSuggestion] = useState<number>(-1);
    const [showCommandPalette, setShowCommandPalette] = useState(false);
    const [showModelPicker, setShowModelPicker] = useState(false);
    const [inputFocused, setInputFocused] = useState(false);

    const commandPaletteRef = useRef<HTMLDivElement>(null);
    const modelPickerRef = useRef<HTMLDivElement>(null);

    const { textareaRef, adjustHeight } = useAutoResizeTextarea({
        minHeight: 60,
        maxHeight: 200,
    });

    const userProfile = useUserStore(useShallow((s): UserProfile => ({
        name: s.name, age: s.age, gender: s.gender,
        weight: s.weight, height: s.height, activityLevel: s.activityLevel,
        selectedWeightGoal: s.selectedWeightGoal, nutritionGoals: s.nutritionGoals,
        nutritionPreferences: s.nutritionPreferences, weeklyBudget: s.weeklyBudget,
        householdSize: s.householdSize,
    })));

    // Close the dropdowns on outside clicks (the toggle buttons handle themselves)
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            const commandButton = document.querySelector('[data-command-button]');
            const modelButton = document.querySelector('[data-model-button]');

            if (commandPaletteRef.current &&
                !commandPaletteRef.current.contains(target) &&
                !commandButton?.contains(target)) {
                setShowCommandPalette(false);
            }

            if (modelPickerRef.current &&
                !modelPickerRef.current.contains(target) &&
                !modelButton?.contains(target)) {
                setShowModelPicker(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Update the input value and derive command palette state from it
    const handleValueChange = (next: string) => {
        setValue(next);
        if (next.startsWith('/') && !next.includes(' ')) {
            setShowCommandPalette(true);
            const matchingSuggestionIndex = visibleCommands.findIndex(
                (cmd) => cmd.prefix.startsWith(next)
            );
            setActiveSuggestion(matchingSuggestionIndex >= 0 ? matchingSuggestionIndex : -1);
        } else {
            setShowCommandPalette(false);
        }
    };

    const handleSendMessage = () => {
        if (value.trim()) {
            const raw = value.trim();
            const resolved = resolveCommand(raw);
            if (resolved) {
                const prompt = resolved.command.buildPrompt({ args: resolved.args, profile: userProfile });
                sendMessage(prompt, raw, {
                    parseAsRecipe: resolved.command.prefix === "/export",
                    setsRecipeContext: resolved.command.prefix === "/recipe",
                    parseAsSuggestions: resolved.command.prefix === "/leftovers",
                });
            } else {
                sendMessage(raw);
            }
            handleValueChange("");
            adjustHeight(true);
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (showCommandPalette) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveSuggestion(prev => prev < visibleCommands.length - 1 ? prev + 1 : 0);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveSuggestion(prev => prev > 0 ? prev - 1 : visibleCommands.length - 1);
            } else if (e.key === 'Tab' || e.key === 'Enter') {
                e.preventDefault();
                if (activeSuggestion >= 0) {
                    handleValueChange(visibleCommands[activeSuggestion].prefix + ' ');
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                setShowCommandPalette(false);
            }
        } else if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (value.trim()) {
                handleSendMessage();
            }
        }
    };

    const selectCommandSuggestion = (index: number) => {
        const cmd = visibleCommands[index];

        if (cmd.paramHint) {
            // Command expects arguments — fill the input so the user can complete it
            handleValueChange(cmd.prefix + " ");
            textareaRef.current?.focus();
            return;
        }

        const prompt = cmd.buildPrompt({ args: "", profile: userProfile });
        sendMessage(prompt, cmd.prefix, { setsRecipeContext: cmd.prefix === "/recipe" });
        setShowCommandPalette(false);
    };

    const handleSuggestionSelect = useCallback((name: string) => {
        const cmd = commands.find(c => c.prefix === "/recipe")!;
        const prompt = cmd.buildPrompt({ args: name, profile: userProfile });
        sendMessage(prompt, `/recipe ${name}`, { setsRecipeContext: true });
    }, [sendMessage, userProfile]);

    // The export toolbar button — /export is hidden from the palette, so it lives
    // on the full commands list
    const handleExport = () => {
        const cmd = commands.find(c => c.prefix === "/export")!;
        const prompt = cmd.buildPrompt({ args: "", profile: userProfile });
        sendMessage(prompt, "Please export the recipe to my board.", { parseAsRecipe: true });
    };

    return {
        value,
        textareaRef,
        adjustHeight,
        inputFocused,
        setInputFocused,
        showCommandPalette,
        setShowCommandPalette,
        showModelPicker,
        setShowModelPicker,
        activeSuggestion,
        commandPaletteRef,
        modelPickerRef,
        handleValueChange,
        handleKeyDown,
        handleSendMessage,
        selectCommandSuggestion,
        handleSuggestionSelect,
        handleExport,
    };
}

export type ChatInputController = ReturnType<typeof useChatInput>;