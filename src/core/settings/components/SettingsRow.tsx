"use client";

import React from "react";
import { ExternalLink, Lock } from "lucide-react";

import { CommandItem } from "@/components/ui/command";
import { useSettingsStore } from "@/core/settings/stores/SettingsStore";
import ShinyText from "@/components/effects/ShinyText";
import { cn } from "@/lib/utils";

// ─── Shared layout primitives ────────────────────────────────────────────────

export function SettingsIconBox({
    children,
    active = false,
    className,
}: {
    children: React.ReactNode;
    active?: boolean;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 [&_svg]:text-inherit!",
                active
                    ? "border-primary/20 bg-primary/10 text-primary"
                    : "border-border/60 bg-muted text-foreground/50",
                className
            )}
        >
            {children}
        </div>
    );
}

export function SettingsRowLabel({ children }: { children: React.ReactNode }) {
    return (
        <span className="text-sm font-medium leading-snug text-foreground">
            {children}
        </span>
    );
}

export function SettingsRowDescription({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <span
            className={cn(
                "mt-0.5 text-xs leading-relaxed text-muted-foreground/75 line-clamp-3",
                className
            )}
        >
            {children}
        </span>
    );
}

// ─── Toggle row (Privacy group) ───────────────────────────────────────────────

interface SettingsToggleRowProps {
    icon: React.ReactNode;
    group: string;
    keywords?: string[];
    label: string;
    description: React.ReactNode;
    active: boolean;
    disabled?: boolean;
    disabledHint?: string;
    learnMoreLabel?: string;
    onSelect: () => void;
    privacyHref?: string;
}

export function SettingsToggleRow({
    icon,
    group,
    keywords,
    label,
    description,
    active,
    disabled = false,
    disabledHint,
    learnMoreLabel = "Learn more",
    onSelect,
    privacyHref,
}: SettingsToggleRowProps) {
    const isDark = useSettingsStore((s) => s.selectedDisplayMode) === "dark";
    const isActive = active && !disabled;

    return (
        <CommandItem
            value={`${group} ${label}`}
            keywords={keywords}
            onSelect={disabled ? undefined : onSelect}
            aria-checked={active}
            aria-disabled={disabled}
            className={cn(
                "group relative cursor-pointer rounded-lg px-3 py-0 my-0.5 transition-all duration-150",
                "data-[selected=true]:bg-accent/40 hover:bg-accent/40",
                disabled && "cursor-default opacity-60"
            )}
        >
            <div className="flex w-full items-center gap-3 py-2.5">
                {/* Icon */}
                <SettingsIconBox active={isActive}>
                    {icon}
                </SettingsIconBox>

                {/* Text */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-center gap-2">
                        {isActive
                            ? <ShinyText text={label} speed={4} pauseOnHover color={isDark ? "#b5b5b5" : "#374151"} shineColor={isDark ? "#ffffff" : "#94a3b8"} className="text-sm font-medium leading-snug" />
                            : <SettingsRowLabel>{label}</SettingsRowLabel>
                        }
                        {disabled && disabledHint && (
                            <span className="flex items-center gap-1 rounded-full border border-border/50 bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground/60">
                                <Lock className="size-2.5" strokeWidth={2} />
                                {disabledHint}
                            </span>
                        )}
                    </div>
                    <SettingsRowDescription>
                        {description}
                        {privacyHref && (
                            <a
                                href={privacyHref}
                                className="ml-1.5 inline-flex items-center gap-0.5 underline underline-offset-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 hover:text-foreground"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {learnMoreLabel}
                                <ExternalLink size={9} strokeWidth={1.5} />
                            </a>
                        )}
                    </SettingsRowDescription>
                </div>
            </div>
        </CommandItem>
    );
}

// ─── Control row (Appearance / Account groups) ───────────────────────────────

export function SettingsControlRow({
    icon,
    group,
    keywords,
    label,
    description,
    children,
}: {
    icon: React.ReactNode;
    group: string;
    keywords?: string[];
    label: string;
    description: string;
    children: React.ReactNode;
}) {
    return (
        <CommandItem
            value={`${group} ${label}`}
            keywords={keywords}
            className="group rounded-lg px-3 py-0 my-0.5 data-[selected=true]:bg-accent/40 hover:bg-accent/40 transition-colors duration-150 cursor-default">
            <div className="flex w-full items-start gap-3 py-2.5">
                {/* Icon */}
                <SettingsIconBox className="mt-0.5">
                    {icon}
                </SettingsIconBox>

                {/* Content */}
                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    <div className="flex flex-col">
                        <SettingsRowLabel>{label}</SettingsRowLabel>
                        <SettingsRowDescription>{description}</SettingsRowDescription>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                        {children}
                    </div>
                </div>
            </div>
        </CommandItem>
    );
}