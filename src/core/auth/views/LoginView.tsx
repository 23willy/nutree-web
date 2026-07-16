"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/core/auth/hooks/useAuth";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { loginSchema, type LoginValues } from "@/core/auth/auth.schemas";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AuthCard from "@/core/auth/components/AuthCard";
import GoogleSignInButton from "@/core/auth/components/GoogleSignInButton";

export default function LoginView() {
    const { loginWithPassword } = useAuth();
    const { rt } = useTranslation("feedback");
    const [serverError, setServerError] = useState<string | null>(null);

    const form = useForm<LoginValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: "", password: "" },
    });

    const onSubmit = async ({ email, password }: LoginValues) => {
        setServerError(null);
        try {
            await loginWithPassword(email, password);
        } catch (error: unknown) {
            setServerError(error instanceof Error ? error.message : "auth.unknown");
        }
    };

    return (
        <AuthCard title="Welcome back" subtitle="Sign in to continue">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                    <div className="px-8 pt-6 flex flex-col gap-4">
                        {serverError && (
                            <Alert variant="destructive">
                                <AlertDescription>{rt(serverError)}</AlertDescription>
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
                                        <Link
                                            href="/forgot-password"
                                            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                                        >
                                            Forgot password?
                                        </Link>
                                    </div>
                                    <FormControl>
                                        <Input
                                            aria-label="password"
                                            type="password"
                                            placeholder="••••••••"
                                            autoComplete="current-password"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <div className="px-8 pb-8 mt-4 flex flex-col gap-3">
                        <button
                            type="submit"
                            disabled={form.formState.isSubmitting}
                            className="w-full rounded-full bg-primary px-5 py-1.5 text-sm font-medium tracking-tight text-primary-foreground transition-opacity hover:opacity-90 active:opacity-75 disabled:pointer-events-none disabled:opacity-50"
                        >
                            {form.formState.isSubmitting ? "Signing in..." : "Sign in"}
                        </button>

                        <div className="relative flex items-center gap-3">
                            <div className="flex-1 h-px bg-border" />
                            <span className="text-xs text-muted-foreground">or</span>
                            <div className="flex-1 h-px bg-border" />
                        </div>

                        <GoogleSignInButton />
                    </div>
                </form>
            </Form>
        </AuthCard>
    );
}