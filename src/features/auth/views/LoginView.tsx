"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { loginSchema, type LoginValues } from "@/features/auth/auth.schemas";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AuthCard from "@/features/auth/components/AuthCard";
import GoogleSignInButton from "@/features/auth/components/GoogleSignInButton";
import { SubmitButton } from "@/components/SubmitButton";

function oauthError(error: string | null): string | null {
    if (!error) {
        return null;
    }

    return error.includes("\"user_blocked\"") ? "auth.user_blocked" : "auth.unknown";
}

export default function LoginView() {
    const { loginWithPassword } = useAuth();
    const { rt } = useTranslation("feedback");
    const { translations: common } = useTranslation("common");
    const searchParams = useSearchParams();
    const [serverError, setServerError] = useState<string | null>(oauthError(searchParams.get("error")));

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
                        <SubmitButton
                            pending={form.formState.isSubmitting}
                            pendingLabel="Signing in..."
                        >
                            Sign in
                        </SubmitButton>

                        <div className="relative flex items-center gap-3">
                            <div className="flex-1 h-px bg-border" />
                            <span className="text-xs text-muted-foreground">or</span>
                            <div className="flex-1 h-px bg-border" />
                        </div>

                        <GoogleSignInButton />

                        <p className="text-center text-xs text-muted-foreground">
                            {common.registerNotice?.terms}{" "}
                            <Link href="/terms-of-service" className="underline">{common.footer?.legal?.["terms-of-service"]}</Link>.{" "}
                            {common.registerNotice?.privacy}{" "}
                            <Link href="/privacy" className="underline">{common.footer?.legal?.privacy}</Link>.
                        </p>
                    </div>
                </form>
            </Form>
        </AuthCard>
    );
}