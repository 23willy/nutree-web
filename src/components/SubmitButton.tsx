"use client";

import React from "react";
import {cn} from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface SubmitButtonProps extends Omit<React.ComponentProps<"button">, "disabled"> {
    pending: boolean;
    pendingLabel: string;
}


const IDLE_STATUS_MESSAGE: string = ""; // announced when idle, must be empty or on mount doesn't work

const BASE_CLASS_NAMES: string = cn(
    "w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-1.5",
    "text-sm font-medium tracking-tight text-primary-foreground",
    "transition-opacity hover:opacity-90 active:opacity-75",
    "aria-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:hover:opacity-75"
);

// Unified approach for submitting forms, reducing redundancy and improving accessibility (focusable, labeled while pending, state announcement)
export function SubmitButton(props: SubmitButtonProps): React.JSX.Element {
    const {
        pending,
        pendingLabel,
        className,
        onClick,
        ...nativeButtonProps
    } = props;

    function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
        if (pending) {
            e.preventDefault();
            return;
        }

        if (onClick !== undefined) {
            onClick(e);
        }
    }

    function renderSpinner(): React.JSX.Element | null {
        if (!pending) {
            return null;
        }

        return (
            <Loader2 className="size-4 animate-spin" aria-hidden="true"></Loader2>
        );
    }

    function renderLabel(): React.ReactNode {
        if (pending) {
            return pendingLabel;
        }

        return props.children;
    }

    function resolveStatusMessage(): string {
        if (pending) {
            return pendingLabel;
        }
        return IDLE_STATUS_MESSAGE;
    }

    return (
        <>
            <button
                {...nativeButtonProps}
                type="submit"
                aria-disabled={pending}
                aria-busy={pending}
                className={cn(BASE_CLASS_NAMES, className)}
                onClick={handleClick}
            >
                {renderSpinner()}
                {renderLabel()}
            </button>

            <span role="status" className="sr-only">
                {resolveStatusMessage()}
            </span>
        </>
    )
}