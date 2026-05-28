"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useScroll } from "@/hooks/use-scroll";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MobileNav } from "@/components/ui/nav/mobile-nav";
import ShinyText from "@/components/ui/ShinyText";
import { useAuth } from "@/core/auth/hooks/useAuth";
import { useSettingsStore } from "@/settings/stores/SettingsStore";
import { HelpCircle, LogOut, Settings } from "lucide-react";
import { getInitials, getStaggerDelay } from "@/components/ui/nav/header.utils";

export const navLinks = [
    { label: "Chat", href: "/chat" },
    { label: "Map", href: "/map" },
    { label: "Recipes", href: "/recipes" },
    { label: "Board", href: "/boards" },
];

const SHINE_SPEED = 0.5;
const STAGGER = 0.15;

interface NavLinkProps {
    label: string;
    href: string;
    isActive: boolean;
    groupActive: boolean;
    staggerDelay: number;
    onHoverStart: () => void;
    onHoverEnd: () => void;
}

function NavLink({ label, href, isActive, groupActive, staggerDelay, onHoverStart, onHoverEnd }: NavLinkProps) {
    const showShimmer = groupActive && !isActive;
    const [shimmerVisible, setShimmerVisible] = useState(false);

    useEffect(() => {
        if (!showShimmer) {
            setShimmerVisible(false);
            return;
        }
        const t = setTimeout(() => setShimmerVisible(true), staggerDelay * 1000);
        return () => clearTimeout(t);
    }, [showShimmer, staggerDelay]);

    return (
        <a href={href} onMouseEnter={onHoverStart} onMouseLeave={onHoverEnd} className="px-2 py-1">
            {shimmerVisible ? (
                <ShinyText
                    text={label}
                    disabled={false}
                    speed={SHINE_SPEED}
                    delay={10}
                    color="color-mix(in oklch, var(--foreground) 35%, transparent)"
                    shineColor="color-mix(in oklch, var(--foreground) 90%, transparent)"
                    className="text-sm inline!"
                />
            ) : (
                <span className={cn(
                    "text-sm select-none transition-colors duration-200",
                    isActive || !groupActive ? "text-foreground/90" : "text-foreground/35"
                )}>
                    {label}
                </span>
            )}
        </a>
    );
}

function NavLinks() {
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const groupActive = activeIndex !== null;

    return (
        <>
            {navLinks.map((link, i) => {
                const staggerDelay = getStaggerDelay(i, activeIndex, STAGGER);
                return (
                    <NavLink
                        key={link.label}
                        label={link.label}
                        href={link.href}
                        isActive={activeIndex === i}
                        groupActive={groupActive}
                        staggerDelay={staggerDelay}
                        onHoverStart={() => setActiveIndex(i)}
                        onHoverEnd={() => setActiveIndex(null)}
                    />
                );
            })}
        </>
    );
}


function UserMenu() {
    const { current, loading, logout } = useAuth();
    const { setSettingsDialogOpened } = useSettingsStore();
    const [open, setOpen] = useState(false);
    const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const scheduleClose = () => {
        closeTimer.current = setTimeout(() => setOpen(false), 400);
    };
    const cancelClose = () => {
        if (closeTimer.current) clearTimeout(closeTimer.current);
    };

    if (loading) return <div className="size-7" />;

    if (!current) {
        return (
            <Button size="sm" variant="outline" asChild>
                <a href="/login">Sign in</a>
            </Button>
        );
    }

    const initials = getInitials(current.name, current.email);

    return (
        <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
            <DropdownMenuTrigger asChild>
                <button
                    onMouseEnter={() => { cancelClose(); setOpen(true); }}
                    onMouseLeave={scheduleClose}
                    className="flex size-7 items-center justify-center rounded-full bg-foreground/10 text-xs font-medium text-foreground/80 hover:bg-foreground/15 transition-colors outline-none"
                >
                    {initials}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                sideOffset={14}
                onMouseEnter={cancelClose}
                onMouseLeave={scheduleClose}
                className="w-52 p-1 bg-linear-to-b from-[#52B788]/[0.14] to-[#52B788]/4 backdrop-blur-2xl border-[#52B788]/25"
            >
                <div className="px-2 py-2 border-b border-[#52B788]/15 mb-1">
                    <p className="text-sm font-medium text-foreground/90 truncate">{current.name || "User"}</p>
                    <p className="text-xs text-foreground/40 truncate">{current.email}</p>
                </div>

                <DropdownMenuItem
                    onClick={() => setSettingsDialogOpened()}
                    className="cursor-pointer text-foreground/70 focus:text-foreground/90"
                >
                    <Settings className="size-3.5" />
                    Settings
                </DropdownMenuItem>

                <DropdownMenuItem
                    className="cursor-pointer text-foreground/70 focus:text-foreground/90"
                >
                    <HelpCircle className="size-3.5" />
                    Need help?
                </DropdownMenuItem>

                <DropdownMenuSeparator className="bg-white/8" />

                <DropdownMenuItem
                    onClick={logout}
                    variant="destructive"
                    className="cursor-pointer"
                >
                    <LogOut className="size-3.5" />
                    Log out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function Header() {
    const scrolled = useScroll(10);

    return (
        <header
            className={cn(
                "sticky top-0 z-50 w-full border-b border-transparent transition-all duration-300 ease-out",
                scrolled
                    ? "border-border/60 bg-background/70 backdrop-blur-xl supports-backdrop-filter:bg-background/50"
                    : "bg-transparent"
            )}
        >
            <nav className="flex h-14 w-full items-center justify-between px-6 md:px-12">
                <a href="/dashboard" className="flex items-baseline gap-0">
                    <span className="text-base font-semibold text-foreground tracking-tight">nutree</span>
                    <span className="text-base text-green-400">.</span>
                </a>
                <div className="hidden items-center gap-1 md:flex">
                    <NavLinks />
                    <div className="ml-3">
                        <UserMenu />
                    </div>
                </div>
                <MobileNav />
            </nav>
        </header>
    );
}
