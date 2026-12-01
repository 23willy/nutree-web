import {KeyboardEvent, ReactNode, useRef} from "react";
import {CommandName, matchCommands, readCommand} from "@/features/chat/commands";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import {useFluidHover, useRegisterFluidHoverItem} from "@/hooks/use-fluid-hover";
import {FluidHoverHighlight} from "@/components/fluid-hover-highlight";
import {cn} from "@/lib/utils";
import {typeClass} from "@/lib/type-scale";
import {fontWeights} from "@/lib/font-weight";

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
                <div className="rounded-xl border bg-card p-1">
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
                </div>
            )}
            {current && (
                <p className={cn(typeClass("caption"), "px-3 text-muted-foreground")}>
                    {t("commands." + current.name + ".label") + " " + t("commands." + current.name + ".paramHint")}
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
            className="relative flex cursor-pointer items-baseline gap-2 rounded-lg px-3 py-2"
        >
              <span className={typeClass("body")} style={{ fontVariationSettings: fontWeights.semibold }}>
                  {"/" + name}
              </span>
            <span className={cn(typeClass("caption"), "text-muted-foreground")}>
                  {t("commands." + name + ".label") + " " + t("commands." + name + ".paramHint")}
              </span>
        </div>
    );
}