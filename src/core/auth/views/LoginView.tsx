"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/core/auth/hooks/useAuth";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";

const formSchema = z.object({
    email: z.string()
        .min(6, { message: "Please enter a valid email address." })
        .max(50, { message: "Please enter a valid email address." })
        .email({ message: "Please enter a valid email address." }),
    password: z.string()
        .min(12, { message: "Password must be at least 12 characters." })
        .max(50, { message: "Password cannot exceed 50 characters." }),
});

type FormValues = z.infer<typeof formSchema>;

export default function LoginView() {
    const { loginWithPassword, register } = useAuth();

    const [serverError, setServerError] = useState<string | null>(null);
    const [isSignUp, setIsSignUp] = useState(false);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            email: "",
            password: "",
        },
    });

    const onSubmit = async ({ email, password }: FormValues) => {
        setServerError(null);
        try {
            if (isSignUp) {
                await register(email, password);
            } else {
                await loginWithPassword(email, password);
            }
        } catch (err: any) {
            setServerError(err.message);
        }
    };

    const handleToggleMode = () => {
        setIsSignUp((prev) => !prev);
        setServerError(null);
        form.reset();
    };

    return (
        <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-background">
            {/* Grid */}
            <div
                className="absolute inset-0 opacity-[0.04]"
                style={{
                    backgroundImage:
                        "linear-gradient(var(--foreground) 1px, transparent 1px), linear-gradient(90deg, var(--foreground) 1px, transparent 1px)",
                    backgroundSize: "48px 48px",
                }}
            />

            {/* Nature gradient — light */}
            <div
                className="absolute inset-0 pointer-events-none dark:hidden"
                style={{
                    background: `
                        radial-gradient(ellipse 70% 55% at 25% 15%, color-mix(in srgb, var(--green-100) 67%, transparent) 0%, transparent 65%),
                        radial-gradient(ellipse 55% 55% at 80% 85%, color-mix(in srgb, var(--green-200) 40%, transparent) 0%, transparent 65%),
                        radial-gradient(ellipse 40% 40% at 60% 50%, color-mix(in srgb, var(--green-50) 53%, transparent) 0%, transparent 60%)
                    `,
                }}
            />

            {/* Nature gradient — dark */}
            <div
                className="absolute inset-0 pointer-events-none hidden dark:block"
                style={{
                    background: `
                        radial-gradient(ellipse 70% 55% at 25% 15%, color-mix(in srgb, var(--green-700) 27%, transparent) 0%, transparent 65%),
                        radial-gradient(ellipse 55% 55% at 80% 85%, color-mix(in srgb, var(--green-600) 20%, transparent) 0%, transparent 65%),
                        radial-gradient(ellipse 40% 40% at 60% 50%, color-mix(in srgb, var(--green-800) 13%, transparent) 0%, transparent 60%)
                    `,
                }}
            />

            <div className="relative w-full max-w-sm">
                {/* Logo */}
                <div className="flex items-center gap-2 mb-6">
                    <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: "var(--green-600)" }}
                    >
                        <svg width="14" height="14" viewBox="0 0 18 18" fill="none">
                            <path
                                d="M9 2L13.5 8H10.5L14 13H9.75V16H8.25V13H4L7.5 8H4.5L9 2Z"
                                fill="white"
                                fillOpacity="0.95"
                            />
                        </svg>
                    </div>
                    <span className="font-semibold text-foreground">Nutree</span>
                </div>

                <Card>
                    <CardHeader className="pb-4">
                        <CardTitle>{isSignUp ? "Create an account" : "Welcome back"}</CardTitle>
                        <CardDescription>
                            {isSignUp ? "Start your nutrition journey" : "Sign in to your account"}
                        </CardDescription>
                    </CardHeader>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)}>
                            <CardContent className="space-y-3">
                                {serverError && (
                                    <Alert variant="destructive">
                                        <AlertDescription>{serverError}</AlertDescription>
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
                                                {!isSignUp && (
                                                    <a
                                                        href="#"
                                                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                                                    >
                                                        Forgot password?
                                                    </a>
                                                )}
                                            </div>
                                            <FormControl>
                                                <Input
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

                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={form.formState.isSubmitting}
                                    style={{ backgroundColor: "var(--green-600)", color: "#fff", border: "none" }}
                                >
                                    {form.formState.isSubmitting
                                        ? isSignUp ? "Creating account..." : "Signing in..."
                                        : isSignUp ? "Create account" : "Sign in"}
                                </Button>

                                <div className="relative flex items-center gap-3 py-1">
                                    <Separator className="flex-1" />
                                    <span className="text-xs text-muted-foreground">or</span>
                                    <Separator className="flex-1" />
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
                            </CardContent>

                            <CardFooter className="flex justify-center pt-2 pb-6">
                                <p className="text-sm text-muted-foreground">
                                    {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                                    <button
                                        type="button"
                                        onClick={handleToggleMode}
                                        className="font-medium hover:underline"
                                        style={{ color: "var(--green-600)" }}
                                    >
                                        {isSignUp ? "Sign in" : "Sign up"}
                                    </button>
                                </p>
                            </CardFooter>
                        </form>
                    </Form>
                </Card>
            </div>
        </div>
    );
}