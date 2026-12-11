"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { registerSchema, type RegisterValues } from "@/features/auth/auth.schemas";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AuthCard from "@/features/auth/components/AuthCard";
import GoogleSignInButton from "@/features/auth/components/GoogleSignInButton";
import { SubmitButton } from "@/components/SubmitButton";

export default function RegisterView() {
    const { register } = useAuth();
    const { rt } = useTranslation("feedback");
    const { translations: common } = useTranslation("common");
    const [serverError, setServerError] = useState<string | null>(null);

    const form = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: { email: "", password: "" },
    });

    const onSubmit = async ({ email, password }: RegisterValues) => {
        setServerError(null);
        try {
            await register(email, password);
        } catch (error: unknown) {
            setServerError(error instanceof Error ? error.message : "auth.unknown");
        }
    };

    return (
        <AuthCard title="Create an account" subtitle="Start your nutrition journey">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                    <div className="px-8 pt-6 flex flex-col gap-4">
                        {serverError && (
                            <Alert variant="destructive">
                                <AlertDescription>
                                    {rt(serverError)}
                                    {serverError === "auth.email_already_exists" && (
                                        <Link href="/forgot-password" className="font-medium underline">
                                            {rt("auth.forgot_password")}
                                        </Link>
                                    )}
                                </AlertDescription>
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
                                    <FormLabel>Password</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="password"
                                            placeholder="••••••••"
                                            autoComplete="new-password"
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
                            pendingLabel="Creating account..."
                        >
                            Create account
                        </SubmitButton>

                        <div className="relative flex items-center gap-3">
                            <div className="flex-1 h-px bg-border" />
                            <span className="text-xs text-muted-foreground">or</span>
                            <div className="flex-1 h-px bg-border" />
                        </div>

                        <GoogleSignInButton />

                        <p className="text-center text-sm text-muted-foreground">
                            Already have an account?{" "}
                            <Link href="/login" className="font-medium underline">
                                Sign in
                            </Link>
                        </p>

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