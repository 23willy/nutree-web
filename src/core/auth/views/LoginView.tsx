"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/core/auth/hooks/useAuth";
import { useTranslation } from "@/core/settings/hooks/useTranslation";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import GradientText from "@/components/effects/GradientText";
import { BGPattern } from "@/components/effects/BGPattern";

const emailSchema = z.string()
    .min(1, { message: "Please enter a email address." })
    .min(6, { message: "Please enter a valid email address." })
    .max(50, { message: "Please enter a valid email address." })
    .email({ message: "Please enter a valid email address." });

const loginSchema = z.object({
    email: emailSchema,
    password: z.string()
        .min(1, { message: "Please enter a password." })
        .max(50, { message: "Password cannot exceed 50 characters." }),
});

const registerSchema = z.object({
    email: emailSchema,
    password: z.string()
        .min(8, { message: "Password must be at least 8 characters." })
        .max(50, { message: "Password cannot exceed 50 characters." }),
});

type FormValues = z.infer<typeof loginSchema>;

export default function LoginView() {
    const { loginWithPassword, register } = useAuth();
    const { rt } = useTranslation("feedback");
    const [serverError, setServerError] = useState<string | null>(null);
    const [isSignUp, setIsSignUp] = useState(false);
    const isSignUpRef = useRef(isSignUp);
    isSignUpRef.current = isSignUp;

    const form = useForm<FormValues>({
        resolver: (values, context, options) =>
            zodResolver(isSignUpRef.current ? registerSchema : loginSchema)(values, context, options),
        defaultValues: { email: "", password: "" },
    });

    const onSubmit = async ({ email, password }: FormValues) => {
        setServerError(null);
        try {
            if (isSignUp) { await register(email, password); }
            else { await loginWithPassword(email, password); }
        } catch (error: unknown) {
            setServerError(error instanceof Error ? error.message : "auth.unknown");
        }
    };

    const handleToggleMode = () => {
        setIsSignUp((prev) => !prev);
        setServerError(null);
        form.reset();
    };

    return (
        <div className="relative min-h-screen flex items-center justify-center p-4 bg-background">

            <BGPattern
                variant="dots"
                mask="fade-edges"
                size={28}
                fill="color-mix(in srgb, var(--foreground) 10%, transparent)"
                className="absolute z-0"
            />

            {/* Liquid glass shell */}
            <div className="relative z-10 w-full max-w-xl">
                <div className="flex w-full rounded-2xl overflow-hidden
                    border border-white/20 dark:border-white/10
                    shadow-[0_8px_48px_rgba(0,0,0,0.18)]
                    backdrop-blur-[2px]">

                {/* Card — 2/3, overlaps image by border-radius so corners reveal image */}
                <div className="flex-2 min-w-0 relative z-10 -mr-[calc(var(--radius)+8px)]">
                    <div className="bg-card backdrop-blur-xl text-card-foreground h-full rounded-r-2xl shadow-[4px_0_20px_rgba(0,0,0,0.10)]">

                        {/* Branding */}
                        <div className="flex items-center gap-2 px-8 pt-8 pb-6">
                            <span className="text-sm font-semibold">nutree</span>
                        </div>

                        <div className="border-t border-border" />

                        <div className="px-8 py-3">
                            <GradientText>
                                <p className="text-xs font-medium text-muted-foreground tracking-wide">
                                    {isSignUp ? "Create an account" : "Welcome back"}
                                    <span className="text-foreground/50"> · {isSignUp ? "Start your nutrition journey" : "Sign in to continue"}</span>
                                </p>
                            </GradientText>
                        </div>

                        <div className="border-t border-border" />

                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)}>
                                <div className="px-8 pt-6 flex flex-col gap-4">
                                    {serverError && (
                                        <Alert variant="destructive">
                                            <AlertDescription>{rt(serverError ?? "")}</AlertDescription>
                                        </Alert>
                                    )}

                                    <FormField
                                        control={form.control}
                                        name="email"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Email</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        id="email"
                                                        aria-label="email"
                                                        placeholder="you@example.com"
                                                        autoComplete="email"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <div className="flex items-center justify-between">
                                                    <FormLabel>Password</FormLabel>
                                                    {!isSignUp && (
                                                        <a href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                                                            Forgot password?
                                                        </a>
                                                    )}
                                                </div>
                                                <FormControl>
                                                    <Input
                                                        id="password"
                                                        aria-label="password"
                                                        type="password"
                                                        placeholder="••••••••"
                                                        autoComplete={isSignUp ? "new-password" : "current-password"}
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="px-8 pb-8 mt-8 flex flex-col gap-3">
                                    <button
                                        type="submit"
                                        disabled={form.formState.isSubmitting}
                                        className="w-full rounded-full bg-primary px-5 py-1.5 text-sm font-medium tracking-tight text-primary-foreground transition-opacity hover:opacity-90 active:opacity-75 disabled:pointer-events-none disabled:opacity-50"
                                    >
                                        {form.formState.isSubmitting
                                            ? isSignUp ? "Creating account..." : "Signing in..."
                                            : isSignUp ? "Create account" : "Sign in"}
                                    </button>

                                    <div className="relative flex items-center gap-3">
                                        <div className="flex-1 h-px bg-border" />
                                        <span className="text-xs text-muted-foreground">or</span>
                                        <div className="flex-1 h-px bg-border" />
                                    </div>

                                    <Button type="button" variant="outline" className="w-full gap-2">
                                        <svg width="16" height="16" viewBox="0 0 24 24">
                                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                        </svg>
                                        Continue with Google
                                    </Button>

                                    <p className="text-center text-sm text-muted-foreground">
                                        {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                                        <button type="button" onClick={handleToggleMode} className="font-medium underline">
                                            {isSignUp ? "Sign in" : "Sign up"}
                                        </button>
                                    </p>
                                </div>
                            </form>
                        </Form>
                    </div>
                </div>

                {/* Image — 1/3 */}
                <div className="flex-1 relative overflow-hidden">
                    <img
                        src="https://cdn.pixabay.com/photo/2023/09/25/12/49/trees-8274904_1280.jpg"
                        alt=""
                        className="w-full h-full object-cover object-left scale-110"
                    />
                    {/* bottom blur */}
                    <div className="absolute bottom-0 left-0 right-0 h-1/2 backdrop-blur-[6px] mask-[linear-gradient(to_top,black_30%,transparent)]" />
                    {/* top blur */}
                    <div className="absolute top-0 left-0 right-0 h-1/3 backdrop-blur-[6px] mask-[linear-gradient(to_bottom,black_30%,transparent)]" />
                    {/* left edge blur into card */}
                    <div className="absolute inset-y-0 left-0 w-8 backdrop-blur-xs mask-[linear-gradient(to_right,black_30%,transparent)]" />
                </div>

                </div>{/* end glass flex */}
            </div>{/* end glass shell */}
        </div>
    );
}