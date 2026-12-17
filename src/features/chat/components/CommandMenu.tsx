import {KeyboardEvent, ReactElement, ReactNode, useRef, useState} from "react";
import {DropdownContent, DropdownMenu, DropdownTrigger} from "@/components/ui/dropdown";
import {CommandName, matchCommands, readCommand} from "@/features/chat/commands";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import {useFluidHover, useRegisterFluidHoverItem} from "@/hooks/use-fluid-hover";
import {FluidHoverHighlight} from "@/components/fluid-hover-highlight";
import {cn} from "@/lib/utils";
import {typeClass} from "@/lib/type-scale";
import {fontWeights} from "@/lib/font-weight";
import {motion} from "motion/react";
import {Elevated} from "@/lib/elevated";
import {popupMotionClass} from "@/lib/popup";
import {spring} from "@/lib/springs";

type CommandMenuProps = {
    draft: string,
    onPick: (name: CommandName) => void;
    children: ReactNode;
};

export function CommandMenu({ draft, onPick, children }: CommandMenuProps) {
    const { t } = useTranslation("chat");

    const listRef = useRef<HTMLDivElement>(null);
    const hover = useFluidHover(listRef, { axis: "y" });

    const matches = matchCommands(draft);

    const open = matches.length > 0;
    const active = Math.min(hover.activeIndex ?? 0, matches.length - 1);
    const current = open ? null : readCommand(draft);


    function handleKey(event: KeyboardEvent<HTMLDivElement>) {
        if (!open || event.nativeEvent.isComposing) {
            return;
        }

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            const step = event.key === "ArrowDown" ? 1 : -1;
            hover.setActiveIndex((active + step + matches.length) % matches.length);
        } else if (event.key === "Enter" || event.key === "Tab") {
            onPick(matches[active]);
        } else {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
    }
    return (
        <div className="flex flex-col gap-2" onKeyDownCapture={handleKey}>
            {open && (
                <motion.div
                    data-side="top"
                    className={cn(popupMotionClass, "self-start")}
                    initial={{ opacity: 0, y: "var(--popup-enter-y)", scaleY: 0.96 }}
                    animate={{ opacity: 1, y: 0, scaleY: 1 }}
                    transition={spring.fast}
                >
                <Elevated offset={2} shadowLevel={3} className="rounded-xl p-1 select-none">
                    <div
                        ref={listRef}
                        onMouseMove={hover.handlers.onMouseMove}
                        onMouseEnter={hover.handlers.onMouseEnter}
                        onClick={hover.handlers.onClick}
                        role="listbox"
                        className="relative flex flex-col"
                    >
                        <FluidHoverHighlight
                            rect={hover.isMeasured ? hover.itemRects[active] ?? null : null}
                            session={hover.session}
                            className="rounded-lg"
                        />
                        {matches.map((name, index) => (
                            <CommandRow
                                key={name}
                                index={index}
                                name={name}
                                active={index === active}
                                registerItem={hover.registerItem}
                                onPick={onPick}
                            />
                        ))}
                    </div>
                </Elevated>
                </motion.div>
            )}
            {current && (
                <p className={cn(typeClass("caption"), "px-3 text-muted-foreground")}>
                    {t("commands." + current.name + ".paramHint")}
                </p>
            )}
            {children}
        </div>
    );
}

type CommandRowProps = {
    index: number;
    name: CommandName;
    active: boolean;
    registerItem: (index: number, element: HTMLElement | null) => void;
    onPick: (name: CommandName) => void;
};

function CommandRow({ index, name, active, registerItem, onPick }: CommandRowProps) {
    const { t } = useTranslation("chat");
    const ref = useRef<HTMLDivElement>(null);
    useRegisterFluidHoverItem(registerItem, index, ref);

    return (
        <div
            ref={ref}
            role="option"
            aria-selected={active}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(name)}
            className={cn(
                "relative z-10 flex h-7 shrink-0 cursor-pointer select-none items-center rounded-lg px-1.5 transition-[color] duration-80",
                typeClass("body", "compact"),
                active ? "text-foreground" : "text-muted-foreground"
            )}
        >
            <span style={{ fontVariationSettings: fontWeights.semibold }}>{"/" + name}</span>
            <span className="ml-2 text-muted-foreground">{t("commands." + name + ".label")}</span>
        </div>
    );
}

// shows a row's data-note muted at its end
export const ROW_NOTE = "after:text-[length:var(--fs-body-compact,12px)] after:leading-[var(--lh-body-compact,18px)] after:tabular-nums after:text-muted-foreground after:content-[attr(data-note)]";

const BAR_GAP = 8;

type BarMenuProps = {
    chip: ReactElement;
    checkedIndex?: number;
    children: ReactNode;
};

// a chip menu that opens above the chat bar, in the same spot as the "/" list
export function BarMenu({ chip, checkedIndex, children }: BarMenuProps) {
    const chipRef = useRef<HTMLButtonElement>(null);
    const [offsets, setOffsets] = useState({ side: BAR_GAP, align: 0 });

    function moveAboveBar(open: boolean) {
        const chipBox = chipRef.current?.getBoundingClientRect();
        const barBox = chipRef.current?.closest("[data-chat-bar]")?.getBoundingClientRect();

        if (!open || !chipBox || !barBox) {
            return;
        }
        setOffsets({ side: chipBox.top - barBox.top + BAR_GAP, align: barBox.left - chipBox.left });
    }

    return (
        <DropdownMenu onOpenChange={moveAboveBar} size="compact">
            <DropdownTrigger ref={chipRef} render={chip}></DropdownTrigger>
            <DropdownContent side="top" sideOffset={offsets.side} alignOffset={offsets.align} checkedIndex={checkedIndex} className="w-auto">
                {children}
            </DropdownContent>
        </DropdownMenu>
    );
}