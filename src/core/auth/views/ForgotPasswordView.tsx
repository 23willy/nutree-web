"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAccount } from "@/core/auth/hooks/useAccount";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/core/auth/auth.schemas";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AuthCard from "@/core/auth/components/AuthCard";

export default function ForgotPasswordView() {
    const { requestRecovery } = useAccount();
    const { rt } = useTranslation("feedback");
    const [serverError, setServerError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);

    const form = useForm<ForgotPasswordValues>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: { email: "" },
    });

    const onSubmit = async ({ email }: ForgotPasswordValues) => {
        setServerError(null);
        try {
            await requestRecovery(email);
            setSubmitted(true);
        } catch (error: unknown) {
            setServerError(error instanceof Error ? error.message : "auth.unknown");
        }
    };

    if (submitted) {
        return (
            <AuthCard title="Check your email" subtitle="A reset link is on its way">
                <div className="px-8 pt-6 pb-8 flex flex-col gap-4">
                    <p className="text-sm text-muted-foreground">
                        If an account exists for that email, we&apos;ve sent a password reset link.
                    </p>
                    <p className="text-center text-sm text-muted-foreground">
                        <Link href="/login" className="font-medium underline">
                            Back to sign in
                        </Link>
                    </p>
                </div>
            </AuthCard>
        );
    }

    return (
        <AuthCard title="Forgot password" subtitle="We'll email you a reset link">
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
                    </div>

                    <div className="px-8 pb-8 mt-4 flex flex-col gap-3">
                        <button
                            type="submit"
                            disabled={form.formState.isSubmitting}
                            className="w-full rounded-full bg-primary px-5 py-1.5 text-sm font-medium tracking-tight text-primary-foreground transition-opacity hover:opacity-90 active:opacity-75 disabled:pointer-events-none disabled:opacity-50"
                        >
                            {form.formState.isSubmitting ? "Sending..." : "Send reset link"}
                        </button>

                        <p className="text-center text-sm text-muted-foreground">
                            Remembered it?{" "}
                            <Link href="/login" className="font-medium underline">
                                Back to sign in
                            </Link>
                        </p>
                    </div>
                </form>
            </Form>
        </AuthCard>
    );
}