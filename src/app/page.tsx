"use client";

import Link from "next/link";
import { useAuth } from "@/core/auth/hooks/useAuth";
import { BGPattern } from "@/components/ui/bg-pattern";
import GradientText from "@/components/ui/GradientText";
import { SettingsView } from "@/settings/components/SettingsView";

export default function Home() {
    const { current, loading } = useAuth();

    return (
        <div className="relative min-h-screen flex flex-col items-center justify-center p-4 bg-background">

            <BGPattern
                variant="dots"
                mask="fade-edges"
                size={28}
                fill="color-mix(in srgb, var(--foreground) 10%, transparent)"
                className="absolute z-0"
            />

            {/* Card */}
            <div className="relative z-10 w-full max-w-sm">
                <div className="rounded-2xl border border-border bg-card text-card-foreground shadow-sm">

                    {/* Branding */}
                    <div className="px-8 pt-8 pb-6">
                        <GradientText className="text-2xl font-semibold tracking-tight rounded-none!">
                            nutree
                        </GradientText>
                    </div>

                    <div className="border-t border-border" />

                    <div className="px-8 py-3">
                        <GradientText>
                            <p className="text-xs font-medium text-muted-foreground tracking-wide">
                                {current ? `Hey, ${current.name || current.email}` : "Welcome"}
                                <span className="text-foreground/50"> · {current ? "ready to continue?" : "get started below"}</span>
                            </p>
                        </GradientText>
                    </div>

                    <div className="border-t border-border" />

                    {/* Actions */}
                    <div className="px-8 pt-6 pb-8 flex flex-col gap-3">
                        {loading ? (
                            <div className="h-8 rounded-full bg-muted animate-pulse" />
                        ) : current ? (
                            <Link
                                href="/dashboard"
                                className="w-full text-center rounded-full bg-primary px-5 py-1.5 text-sm font-medium tracking-tight text-primary-foreground transition-opacity hover:opacity-90 active:opacity-75"
                            >
                                Go to Dashboard
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="w-full text-center rounded-full bg-primary px-5 py-1.5 text-sm font-medium tracking-tight text-primary-foreground transition-opacity hover:opacity-90 active:opacity-75"
                                >
                                    Sign in
                                </Link>
                                <Link
                                    href="/login"
                                    className="w-full text-center rounded-full border border-border px-5 py-1.5 text-sm font-medium tracking-tight text-foreground transition-colors hover:bg-muted"
                                >
                                    Create account
                                </Link>
                            </>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-4 flex items-center justify-between px-1">
                    <div className="flex gap-4 text-xs text-muted-foreground">
                        <Link href="/imprint" className="hover:text-foreground transition-colors">Imprint</Link>
                        <Link href="/tos" className="hover:text-foreground transition-colors">Terms of Service</Link>
                    </div>
                    <SettingsView />
                </div>
                <div className="mt-2 px-1 text-[0.65rem] text-muted-foreground/50 flex flex-col gap-0.5">
                    <span>nutree v{process.env.NEXT_PUBLIC_APP_VERSION} · {process.env.NODE_ENV}</span>
                    <span suppressHydrationWarning>{process.env.NEXT_PUBLIC_GIT_COMMIT_SHA} · {process.env.NEXT_PUBLIC_BUILD_DATE ? new Date(process.env.NEXT_PUBLIC_BUILD_DATE).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</span>
                </div>
            </div>

        </div>
    );
}