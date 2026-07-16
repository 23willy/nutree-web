"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAccount } from "@/core/auth/hooks/useAccount";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { resetPasswordSchema, type ResetPasswordValues } from "@/core/auth/auth.schemas";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AuthCard from "@/core/auth/components/AuthCard";

export default function ResetPasswordView() {
    const searchParams = useSearchParams();
    const userId = searchParams.get("userId");
    const secret = searchParams.get("secret");

    const { confirmRecovery } = useAccount();
    const { rt } = useTranslation("feedback");
    const [serverError, setServerError] = useState<string | null>(null);
    const [succeeded, setSucceeded] = useState(false);

    const form = useForm<ResetPasswordValues>({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: { password: "", confirmPassword: "" },
    });

    const onSubmit = async ({ password }: ResetPasswordValues) => {
        if (!userId || !secret) return;
        setServerError(null);
        try {
            await confirmRecovery(userId, secret, password);
            setSucceeded(true);
        } catch (error: unknown) {
            setServerError(error instanceof Error ? error.message : "auth.unknown");
        }
    };

    if (!userId || !secret) {
        return (
            <AuthCard title="Invalid link" subtitle="Something's missing">
                <div className="px-8 pt-6 pb-8 flex flex-col gap-4">
                    <p className="text-sm text-muted-foreground">
                        This reset link is invalid or incomplete.
                    </p>
                    <p className="text-center text-sm text-muted-foreground">
                        <Link href="/forgot-password" className="font-medium underline">
                            Request a new link
                        </Link>
                    </p>
                </div>
            </AuthCard>
        );
    }

    if (succeeded) {
        return (
            <AuthCard title="Password reset" subtitle="You're all set">
                <div className="px-8 pt-6 pb-8 flex flex-col gap-4">
                    <p className="text-sm text-muted-foreground">
                        Your password has been reset.
                    </p>
                    <p className="text-center text-sm text-muted-foreground">
                        <Link href="/login" className="font-medium underline">
                            Sign in
                        </Link>
                    </p>
                </div>
            </AuthCard>
        );
    }

    return (
        <AuthCard title="Reset password" subtitle="Choose a new password">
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
                            name="password"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>New password</FormLabel>
                                    <FormControl>
                                        <Input
                                            aria-label="new password"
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

                        <FormField
                            control={form.control}
                            name="confirmPassword"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Confirm password</FormLabel>
                                    <FormControl>
                                        <Input
                                            aria-label="confirm password"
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
                        <button
                            type="submit"
                            disabled={form.formState.isSubmitting}
                            className="w-full rounded-full bg-primary px-5 py-1.5 text-sm font-medium tracking-tight text-primary-foreground transition-opacity hover:opacity-90 active:opacity-75 disabled:pointer-events-none disabled:opacity-50"
                        >
                            {form.formState.isSubmitting ? "Resetting..." : "Reset password"}
                        </button>

                        <p className="text-center text-sm text-muted-foreground">
                            Link expired?{" "}
                            <Link href="/forgot-password" className="font-medium underline">
                                Request a new one
                            </Link>
                        </p>
                    </div>
                </form>
            </Form>
        </AuthCard>
    );
}