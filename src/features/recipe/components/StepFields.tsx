import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { IconButton } from "@/features/chat/components/ChatSidebar";
import { emptySlotClass, inlineFieldClass, rowActionClass } from "@/features/recipe/components/InlineField";
import { SectionCount, sectionHeadingClass } from "@/features/recipe/components/RecipeDetails";

// grows with its text; field-sizing does it where supported, the height reset covers the rest
function fitHeight(textarea: HTMLTextAreaElement | null) {
    if (!textarea) {
        return;
    }
    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + "px";
}

type StepRowProps = {
    step: string;
    index: number;
    onChange: (step: string) => void;
    onEnter: () => void;
    onBackspaceEmpty: () => void;
    onRemove: () => void;
};

function StepRow({ step, index, onChange, onEnter, onBackspaceEmpty, onRemove }: StepRowProps) {
    const { t } = useTranslation("chat");
    // same rule as AutoWidthInput: a step that started empty stays framed for the whole edit, one that started with text stays plain
    const [slot] = useState(step === "");

    function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            onEnter();
        }
        if (event.key === "Backspace" && step === "") {
            event.preventDefault();
            onBackspaceEmpty();
        }
    }

    return (
        <li className="group/row">
            {/* items-start + the button's margin put its centre on the first text line, also when the step wraps */}
            <div className="relative flex items-start gap-1">
                <textarea
                    ref={fitHeight}
                    data-step={index}
                    rows={1}
                    value={step}
                    placeholder={t("recipe.stepPlaceholder")}
                    aria-label={t("recipe.stepLabel", { count: index + 1 })}
                    onChange={(event) => {
                        onChange(event.target.value);
                        fitHeight(event.target);
                    }}
                    onKeyDown={handleKey}
                    className={cn(inlineFieldClass, "-my-0.5 block flex-1 resize-none py-0.5 [field-sizing:content]", slot ? cn("mx-0 my-0 min-h-7 px-2 py-1", step === "" && emptySlotClass) : "-mx-2")}
                ></textarea>
                <div className={cn(rowActionClass, slot && "my-0")}>
                    <IconButton label={t("recipe.removeStep")} icon={X} onClick={onRemove}></IconButton>
                </div>
            </div>
        </li>
    );
}

// one field per step in the same numbered list as the reading view: Enter starts the next step, Backspace in an empty one removes it
export function StepFields({ steps, onChange }: { steps: string[]; onChange: (steps: string[]) => void }) {
    const { t } = useTranslation("chat");
    const listRef = useRef<HTMLOListElement>(null);
    const focusIndex = useRef<number | null>(null);

    // the step added or left by Enter / Backspace gets the cursor at its end once it has rendered
    useEffect(() => {
        if (focusIndex.current === null) {
            return;
        }
        const field = listRef.current?.querySelector<HTMLTextAreaElement>(`[data-step="${focusIndex.current}"]`);
        field?.focus();
        field?.setSelectionRange(field.value.length, field.value.length);
        focusIndex.current = null;
    });

    function insertAfter(index: number) {
        focusIndex.current = index + 1;
        onChange(steps.toSpliced(index + 1, 0, ""));
    }

    function remove(index: number) {
        focusIndex.current = Math.max(0, index - 1);
        onChange(steps.toSpliced(index, 1));
    }

    return (
        <>
            <h2 className={sectionHeadingClass}>
                {t("recipe.steps")}
                <SectionCount count={steps.filter((step) => step.trim() !== "").length}></SectionCount>
                <span className="not-typeset -my-1.5 ml-auto">
                    <IconButton label={t("recipe.addStep")} icon={Plus} onClick={() => insertAfter(steps.length - 1)}></IconButton>
                </span>
            </h2>
            <ol ref={listRef}>
                {steps.map((step, index) => (
                    <StepRow
                        key={index}
                        index={index}
                        step={step}
                        onChange={(next) => onChange(steps.map((current, i) => (i === index ? next : current)))}
                        onEnter={() => insertAfter(index)}
                        onBackspaceEmpty={() => index > 0 && remove(index)}
                        onRemove={() => remove(index)}
                    ></StepRow>
                ))}
            </ol>
        </>
    );
}
