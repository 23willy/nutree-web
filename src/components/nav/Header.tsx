// Efferd - https://efferd.com by Shaban
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useScroll } from "@/hooks/useScroll";
import { Button } from "@/components/ui/button";
import { MobileNav } from "@/components/nav/MobileNav";
import ShinyText from "@/components/effects/ShinyText";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { LANGUAGE_OPTIONS, useSettingsStore } from "@/features/settings/stores/SettingsStore";
import { useLocale, useRoutePathname, useTranslation } from "@/features/settings/hooks/useTranslation";
import { isLanguagePreference } from "@/locales/registry";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Database, LogOut, Settings, UserRound } from "lucide-react";
import { DropdownContent, DropdownMenu, DropdownSeparator, DropdownTrigger } from "@/components/ui/dropdown";
import { MenuItem } from "@/components/ui/menu-item";
import { getInitials, getStaggerDelay } from "@/components/nav/Header.utils";

export const navLinks = [
    { label: "Chat", href: "/chat" },
    { label: "Recipes", href: "/recipes" },
    { label: "Map", href: "/map" },
    { label: "Boards", href: "/boards" },
    { label: "FAQ", href: "/faq" },
];

const SHINE_SPEED = 0.5;
const MENU_ROW = "h-8 gap-2 px-2 [&_span]:text-sm";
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
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setShimmerVisible(false);
            return;
        }
        const t = setTimeout(() => setShimmerVisible(true), staggerDelay * 1000);
        return () => clearTimeout(t);
    }, [showShimmer, staggerDelay]);

    return (
        <Link href={href} onMouseEnter={onHoverStart} onMouseLeave={onHoverEnd} className="px-2 py-1">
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
        </Link>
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

export type NavAuth = Pick<ReturnType<typeof useAuth>, "current" | "loading" | "logout">;

function currentMenuRow(pathname: string) {
    if (pathname === "/your-profile") return 1;
    if (pathname === "/your-data") return 2;
    return undefined;
}

function UserMenu({ current, loading, logout }: NavAuth) {
    const { setSettingsDialogOpened } = useSettingsStore();
    const { translations } = useTranslation("common");
    const tm = translations.userMenu;
    const { translations: boards } = useTranslation("boards");

    const pathname = useRoutePathname();
    const router = useRouter();

    if (loading) return <div className="size-7" />;

    if (!current) {
        const onLoginPage = pathname === "/login";
        return (
            <Button size="sm" variant="outline" asChild>
                <Link href={onLoginPage ? "/register" : "/login"}>
                    {onLoginPage ? boards.invitePage?.register : boards.invitePage?.login}
                </Link>
            </Button>
        );
    }

    const initials = getInitials(current.name, current.email);

    return (
        <DropdownMenu size="compact">
            <DropdownTrigger
                openOnHover
                closeDelay={120}
                render={
                    <button aria-label={tm?.menu} className="flex size-7 items-center justify-center rounded-full bg-foreground/10 text-xs font-medium text-foreground/80 outline-none transition-colors hover:bg-foreground/15 data-[state=open]:bg-foreground/15 focus-visible:ring-2 focus-visible:ring-focus-ring">
                        {initials}
                    </button>
                }
            ></DropdownTrigger>
            <DropdownContent align="end" sideOffset={10} checkedIndex={currentMenuRow(pathname)} className="w-52 rounded-md border border-border/60 !bg-background/65 !shadow-none backdrop-blur-xl">
                <div className="px-2 py-2">
                    <p className="truncate text-sm font-medium text-foreground/90">{current.name || tm?.fallbackName}</p>
                    <p className="truncate text-xs text-foreground/40">{current.email}</p>
                </div>
                <DropdownSeparator></DropdownSeparator>
                <MenuItem index={0} icon={Settings} label={tm?.settings ?? ""} onSelect={() => setSettingsDialogOpened()} className={MENU_ROW}></MenuItem>
                <MenuItem index={1} icon={UserRound} label={tm?.profile ?? ""} onSelect={() => router.push("/your-profile")} className={MENU_ROW}></MenuItem>
                <MenuItem index={2} icon={Database} label={tm?.yourData ?? ""} onSelect={() => router.push("/your-data")} className={MENU_ROW}></MenuItem>
                <DropdownSeparator></DropdownSeparator>
                <MenuItem index={3} icon={LogOut} label={tm?.logout ?? ""} onSelect={logout} className={MENU_ROW + " data-[highlighted]:[&_span]:!text-destructive data-[highlighted]:[&_svg]:!text-destructive"}></MenuItem>
            </DropdownContent>
        </DropdownMenu>
    );
}

// the compact language picker for the reduced header; same store and options as the settings dialog.
function LanguageSelect() {
    const selectedLanguage = useSettingsStore((state) => state.selectedLanguage);
    const setSelectedLanguage = useSettingsStore((state) => state.setSelectedLanguage);
    const { translations } = useTranslation("settings");
    const locale = useLocale();
    const shownLanguage = selectedLanguage === "Default" ? locale : selectedLanguage;

    return (
        <Select
            value={shownLanguage}
            onValueChange={(value) => { if (isLanguagePreference(value)) setSelectedLanguage(value); }}
            size="compact"
        >
            <SelectTrigger variant="borderless" aria-label={translations.appearance?.language?.title} className="w-auto min-w-0" />
            <SelectContent>
                {LANGUAGE_OPTIONS.map((option, index) => (
                    <SelectItem key={option.value} index={index} value={option.value}>{option.value === "Default" ? translations.appearance?.language?.default : option.label}</SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

interface HeaderProps {
    focus?: boolean
    glass?: boolean
}

// the app header; focus mode (onboarding) keeps only the wordmark, a language picker and the account menu, because the nav links would bounce back anyway.
export function Header({ focus = false, glass = false }: HeaderProps) {
    const glassy = useScroll(10) || glass;
    const { current, loading, logout } = useAuth();

    const wordmark = (
        <>
            <span className="text-base font-semibold text-foreground tracking-tight">nutree</span>
            <span className="text-base text-brand">.</span>
        </>
    );

    return (
        <header
            className={cn(
                "sticky top-0 z-40 w-full border-b border-transparent transition-all duration-300 ease-out",
                glassy
                    ? "border-border/60 bg-background/70 backdrop-blur-xl supports-backdrop-filter:bg-background/50"
                    : "bg-transparent"
            )}
        >
            <nav className="flex h-14 w-full items-center justify-between px-6 md:px-12">
                {focus ? (
                    <span className="flex items-baseline gap-0">{wordmark}</span>
                ) : (
                    <Link href="/dashboard" className="flex items-baseline gap-0">{wordmark}</Link>
                )}
                {focus ? (
                    <div className="flex items-center gap-3">
                        <LanguageSelect />
                        <UserMenu current={current} loading={loading} logout={logout}></UserMenu>
                    </div>
                ) : (
                    <>
                        <div className="hidden items-center gap-1 md:flex">
                            <NavLinks></NavLinks>
                            <div className="ml-3">
                                <UserMenu current={current} loading={loading} logout={logout}></UserMenu>
                            </div>
                        </div>
                        <MobileNav current={current} loading={loading} logout={logout}></MobileNav>
                    </>
                )}
            </nav>
        </header>
    );
}