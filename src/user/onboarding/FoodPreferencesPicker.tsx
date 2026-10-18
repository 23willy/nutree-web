"use client";

import {useRef, useState} from "react";
import {Heart, HeartOff, LucideIcon, Skull, X} from "lucide-react";
import {Diet, FoodPreferences} from "@/user/stores/UserStore";
import {Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList} from "@/components/ui/combobox";
import {normalizeDisplayName} from "@/core/auth/utils/normalizeDisplayName";
import onboardingJson from "@/locales/english/onboarding.json";

type FoodPreferencesLabels = typeof onboardingJson.onboarding.step3Goals.foodPreferences;
type Level = keyof FoodPreferences;

const LEVELS: Level[] = ["love", "ratherNot", "never"];

const FOOD_ITEMS = ["gluten", "dairy", "eggs", "nuts", "fish", "shellfish", "mushrooms", "coriander", "olives", "onions", "garlic", "spicy"] as const;
type FoodItem = typeof FOOD_ITEMS[number];

const HIDDEN_BY_DIET: Record<Diet, readonly string[]> = {
    omnivore: [],
    pescetarian: [],
    vegetarian: ["fish", "shellfish"],
    vegan: ["dairy", "eggs", "fish", "shellfish"],
}

const NEXT: Record<Level, Level> = { love: "ratherNot", ratherNot: "never", never: "love" };

const ICONS: Record<Level, LucideIcon> = { love: Heart, ratherNot: HeartOff, never: Skull };

const STYLES: Record<Level, string> = {
    love: "bg-primary text-primary-foreground border-primary",
    ratherNot: "bg-muted text-foreground border-foreground/30",
    never: "bg-destructive/10 text-destructive border-destructive",
}

const MAX_CUSTOM = 10;
const MAX_LENGTH = 30;

const isFoodItem = (item: string): item is FoodItem => (FOOD_ITEMS as readonly string[]).includes(item);

// returns the list an item sits in, or undefined when it is in none.
function levelOf(prefs: FoodPreferences, item: string): Level | undefined {
    return LEVELS.find((level) => prefs[level].includes(item));
}

// moves an item into one list, or out of all of them without a level, so it never sits in two.
function moveTo(prefs: FoodPreferences, item: string, level?: Level): FoodPreferences {
    const next: FoodPreferences = {
        love: prefs.love.filter((i) => i !== item),
        ratherNot: prefs.ratherNot.filter((i) => i !== item),
        never: prefs.never.filter((i) => i !== item),
    };
    if (level) next[level] = [...next[level], item];
    return next;
}

// drops the built-in foods the diet already excludes; runs on save, so switching diets back and forth keeps picks.
export function pruneForDiet(prefs: FoodPreferences, diet: Diet): FoodPreferences {
    const hidden = HIDDEN_BY_DIET[diet];
    return {
        love: prefs.love.filter((i) => !hidden.includes(i)),
        ratherNot: prefs.ratherNot.filter((i) => !hidden.includes(i)),
        never: prefs.never.filter((i) => !hidden.includes(i)),
    };
}

interface Props {
    value: FoodPreferences
    onChange: (value: FoodPreferences) => void
    diet: Diet
    labels?: FoodPreferencesLabels
}

// the ff combobox on top (only a row's like/dislike button adds; enter adds a dislike), the added foods below as wrapping chips that tap through like → dislike → never, × removes.
export function FoodPreferencesPicker({ value, onChange, diet, labels }: Props) {
    const [order, setOrder] = useState<string[]>(() => LEVELS.flatMap((level) => value[level]));
    const pickLevel = useRef<Level>("ratherNot");

    const hidden = HIDDEN_BY_DIET[diet];
    const chips = order.filter((item) => levelOf(value, item) && !hidden.includes(item));
    const customCount = chips.filter((item) => !isFoodItem(item)).length;

    const labelOf = (item: string) => isFoodItem(item) ? labels?.items[item] ?? item : item;

    const suggestions = FOOD_ITEMS
        .filter((item) => !hidden.includes(item) && !chips.includes(item))
        .map((item) => ({ value: item, label: labelOf(item) }));

    const add = (text: string, level: Level) => {
        const clean = normalizeDisplayName(text).slice(0, MAX_LENGTH);
        if (!clean) return;
        const lower = clean.toLowerCase();
        if (chips.some((item) => item.toLowerCase() === lower || labelOf(item).toLowerCase() === lower)) return;
        const item = FOOD_ITEMS.find((food) => food === clean || labelOf(food).toLowerCase() === lower) ?? clean;
        if (!isFoodItem(item) && customCount >= MAX_CUSTOM) return;
        setOrder([item, ...order]);
        onChange(moveTo(value, item, level));
    }

    const remove = (item: string) => {
        setOrder(order.filter((i) => i !== item));
        onChange(moveTo(value, item));
    }

    const LikeIcon = ICONS.love;
    const DislikeIcon = ICONS.ratherNot;

    return (
        <div className="flex flex-col gap-2">
            <Combobox
                multiple
                items={suggestions}
                value={[]}
                onValueChange={(picked) => {
                    if (picked[0]) add(picked[0], pickLevel.current);
                    pickLevel.current = "ratherNot";
                }}
                onCreate={customCount < MAX_CUSTOM ? (query) => { add(query, "ratherNot") } : undefined}
                createLabel={(query) => `${labels?.add} "${query}"`}
            >
                <ComboboxInput placeholder={labels?.addPlaceholder} />
                <ComboboxContent>
                    <ComboboxEmpty className="[&:not(:empty)]:py-2">{labels?.noMatch}</ComboboxEmpty>
                    <ComboboxList>
                        {(item) => typeof item !== "string" && (
                            <ComboboxItem
                                key={item.value}
                                value={item.value}
                                onClick={(e) => {
                                    const level = (e.target as Element).closest("[data-level]")?.getAttribute("data-level");
                                    if (level !== "love" && level !== "ratherNot") e.preventDefault();
                                    else pickLevel.current = level;
                                }}
                            >
                                <span className="flex items-center justify-between gap-2">
                                    <span className="truncate">{item.label}</span>
                                    <span className="flex gap-0.5">
                                        <span data-level="love" title={labels?.levels.love} className="-my-1.5 p-1.5 rounded-md text-muted-foreground hover:text-primary">
                                            <LikeIcon size={14} />
                                        </span>
                                        <span data-level="ratherNot" title={labels?.levels.ratherNot} className="-my-1.5 p-1.5 rounded-md text-muted-foreground hover:text-foreground">
                                            <DislikeIcon size={14} />
                                        </span>
                                    </span>
                                </span>
                            </ComboboxItem>
                        )}
                    </ComboboxList>
                </ComboboxContent>
            </Combobox>
            {chips.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {chips.map((item) => {
                        const level = levelOf(value, item)!;
                        const Icon = ICONS[level];
                        return (
                            <span key={item} className={`inline-flex h-9 shrink-0 items-center rounded-lg border text-sm transition-colors ${STYLES[level]}`}>
                                <button
                                    type="button"
                                    onClick={() => onChange(moveTo(value, item, NEXT[level]))}
                                    aria-label={`${labelOf(item)}: ${labels?.levels[level]}`}
                                    className="inline-flex h-full items-center gap-1.5 pl-3 pr-1.5"
                                >
                                    <Icon size={14} />
                                    {labelOf(item)}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => remove(item)}
                                    aria-label={`${labelOf(item)}: ${labels?.remove}`}
                                    className="h-full pr-2 opacity-60 hover:opacity-100"
                                >
                                    <X size={12} />
                                </button>
                            </span>
                        )
                    })}
                </div>
            )}
            {chips.length > 0 && (
                <p className="text-xs text-muted-foreground">{labels?.hint}</p>
            )}
        </div>
    )
}
