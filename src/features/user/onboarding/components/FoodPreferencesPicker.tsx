"use client";

import {ReactNode, useEffect, useRef, useState} from "react";
import {z} from "zod";
import {AnimatePresence, motion} from "motion/react";
import {Check, Heart, HeartOff, LucideIcon, Skull, X} from "lucide-react";
import {spring} from "@/lib/springs";
import {useFluidHover, useRegisterFluidHoverItem} from "@/hooks/use-fluid-hover";
import {FluidHoverHighlight} from "@/components/fluid-hover-highlight";
import {Diet, FoodPreferences} from "@/features/user/stores/UserStore";
import {Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList} from "@/components/ui/combobox";
import {normalizeDisplayName} from "@/features/auth/utils/normalizeDisplayName";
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
    love: "bg-brand/10 text-brand border-brand/40",
    ratherNot: "bg-active text-foreground border-border",
    never: "bg-brand-red/10 text-brand-red border-brand-red/40",
}

const MAX_CUSTOM = 10;
const MAX_LENGTH = 30;
const FEEDBACK_MS = 1000;
const LEAVE_MS = 160;

// one taste entry: 2–30 characters with at least one letter, so numbers or symbols alone never reach the prompt.
export const foodEntrySchema = z.string().trim().min(2).max(MAX_LENGTH).regex(/\p{L}/u);

const isValidEntry = (text: string) => foodEntrySchema.safeParse(normalizeDisplayName(text).slice(0, MAX_LENGTH)).success;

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

// the visible chip: registers once with the row's fluid hover so the shared highlight can find it.
function ChipFrame({ index, registerItem, className, children }: { index: number, registerItem: (index: number, element: HTMLElement | null) => void, className: string, children: ReactNode }) {
    const ref = useRef<HTMLSpanElement>(null);
    useRegisterFluidHoverItem(registerItem, index, ref);
    return <span ref={ref} className={className}>{children}</span>;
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
    const [feedback, setFeedback] = useState<{ item: string, level: Level, leaving: boolean }[]>([]);
    const chipsRef = useRef<HTMLDivElement>(null);
    const chipHover = useFluidHover(chipsRef, { axis: "xy" });
    const pickLevel = useRef<Level>("ratherNot");
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

    useEffect(() => () => timers.current.forEach(clearTimeout), []);

    const hidden = HIDDEN_BY_DIET[diet];
    const chips = order.filter((item) => levelOf(value, item) && !hidden.includes(item));
    const customCount = chips.filter((item) => !isFoodItem(item)).length;

    const labelOf = (item: string) => isFoodItem(item) ? labels?.items[item] ?? item : item;

    const suggestions = FOOD_ITEMS
        .filter((item) => !hidden.includes(item) && (!chips.includes(item) || feedback.some((f) => f.item === item)))
        .map((item) => ({ value: item, label: labelOf(item) }));

    const add = (text: string, level: Level) => {
        const clean = normalizeDisplayName(text).slice(0, MAX_LENGTH);
        if (!clean) return;
        const lower = clean.toLowerCase();
        if (chips.some((item) => item.toLowerCase() === lower || labelOf(item).toLowerCase() === lower)) return;
        const item = FOOD_ITEMS.find((food) => food === clean || labelOf(food).toLowerCase() === lower) ?? clean;
        if (!isFoodItem(item) && (customCount >= MAX_CUSTOM || !isValidEntry(item))) return;
        setOrder([item, ...order]);
        onChange(moveTo(value, item, level));
        if (isFoodItem(item)) showFeedback(item, level);
    }

    // the picked row confirms in place, then fades and folds away before it leaves the list
    const showFeedback = (item: string, level: Level) => {
        setFeedback((current) => [...current.filter((f) => f.item !== item), { item, level, leaving: false }]);
        timers.current.push(setTimeout(() => setFeedback((current) => current.map((f) => f.item === item ? { ...f, leaving: true } : f)), FEEDBACK_MS));
        timers.current.push(setTimeout(() => setFeedback((current) => current.filter((f) => f.item !== item)), FEEDBACK_MS + LEAVE_MS));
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
                createLabel={(query) => isValidEntry(query)
                    ? `${labels?.add} "${query}"`
                    : <span className="text-muted-foreground opacity-60">{labels?.invalid}</span>}
            >
                <ComboboxInput placeholder={labels?.addPlaceholder} />
                <ComboboxContent className="max-h-[min(202px,var(--radix-popover-content-available-height))]">
                    <ComboboxEmpty className="[&:not(:empty)]:py-2">{labels?.noMatch}</ComboboxEmpty>
                    <ComboboxList>
                        {(item) => {
                            if (typeof item === "string") return null;
                            const done = feedback.find((f) => f.item === item.value);
                            return (
                                <ComboboxItem
                                    key={item.value}
                                    value={item.value}
                                    className={done?.leaving
                                        ? "[&>span:last-child]:hidden h-0 overflow-hidden opacity-0 transition-[color,height,opacity] duration-160 motion-reduce:transition-[color,opacity]"
                                        : "[&>span:last-child]:hidden"}
                                    onClick={(e) => {
                                        const level = (e.target as Element).closest("[data-level]")?.getAttribute("data-level");
                                        if (done || (level !== "love" && level !== "ratherNot")) e.preventDefault();
                                        else pickLevel.current = level;
                                    }}
                                >
                                    <span className="grid w-full">
                                        <span aria-hidden={!!done} className={`col-start-1 row-start-1 flex items-center justify-between gap-2 transition-opacity duration-80 ${done ? "pointer-events-none opacity-0" : ""}`}>
                                            <span className="truncate">{item.label}</span>
                                            <span className="-mr-1.5 flex gap-0.5">
                                                <span data-level="love" title={labels?.levels.love} className="-my-1.5 p-1.5 rounded-md text-muted-foreground hover:text-primary">
                                                    <LikeIcon size={14} />
                                                </span>
                                                <span data-level="ratherNot" title={labels?.levels.ratherNot} className="-my-1.5 p-1.5 rounded-md text-muted-foreground hover:text-foreground">
                                                    <DislikeIcon size={14} />
                                                </span>
                                            </span>
                                        </span>
                                        <span aria-live="polite" className={`col-start-1 row-start-1 flex items-center gap-1.5 text-foreground transition-opacity duration-80 ${done ? "" : "pointer-events-none opacity-0"}`}>
                                            {done && (
                                                <>
                                                    <Check size={14} className="shrink-0 text-foreground" />
                                                    <span className="truncate">{labels?.added[done.level as "love" | "ratherNot"]?.replace("{item}", item.label)}</span>
                                                </>
                                            )}
                                        </span>
                                    </span>
                                </ComboboxItem>
                            );
                        }}
                    </ComboboxList>
                </ComboboxContent>
            </Combobox>
            <div ref={chipsRef} {...chipHover.handlers} className="relative flex flex-wrap gap-2">
                <FluidHoverHighlight hover={chipHover} className="rounded-lg" />
                <AnimatePresence initial={false} mode="popLayout">
                    {chips.map((item, index) => {
                        const level = levelOf(value, item)!;
                        const Icon = ICONS[level];
                        return (
                            <motion.span
                                key={item}
                                layout
                                initial={{ opacity: 0, scale: 0.96 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.96, transition: spring.fast.exit }}
                                transition={spring.moderate}
                                className="relative inline-flex shrink-0"
                            >
                                <ChipFrame
                                    index={index}
                                    registerItem={chipHover.registerItem}
                                    className={`inline-flex h-9 items-center rounded-lg border text-sm transition-colors duration-80 ${STYLES[level]}`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => onChange(moveTo(value, item, NEXT[level]))}
                                        aria-label={`${labelOf(item)}: ${labels?.levels[level]}`}
                                        className="inline-flex h-full items-center gap-1.5 pl-3 pr-1"
                                    >
                                        <Icon size={14} />
                                        {labelOf(item)}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => remove(item)}
                                        aria-label={`${labelOf(item)}: ${labels?.remove}`}
                                        className="mr-1 flex size-7 items-center justify-center rounded-md opacity-70 transition-[opacity,background-color] duration-80 hover:bg-hover hover:opacity-100"
                                    >
                                        <X size={14} />
                                    </button>
                                </ChipFrame>
                            </motion.span>
                        )
                    })}
                </AnimatePresence>
            </div>
            {chips.length > 0 && (
                <p className="text-xs text-muted-foreground">{labels?.hint}</p>
            )}
        </div>
    )
}
