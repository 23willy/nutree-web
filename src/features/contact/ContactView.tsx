"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

import { Header } from "@/components/nav/Header";
import { SimpleFooter } from "@/components/nav/Footer";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SubmitButton } from "@/components/SubmitButton";
import { useZodForm } from "@/hooks/useZodForm";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { contactSchema, type ContactValues } from "@/features/contact/contact.schema";
import { spring } from "@/lib/springs";

async function sendContactMessage(values: ContactValues): Promise<void> {
    const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
    });

    if (!response.ok) {
        const { error } = await response.json().catch(() => ({}));
        throw new Error(error ?? "auth.unknown");
    }
}

export default function ContactView() {
    const { translations } = useTranslation("common");
    const { rt } = useTranslation("feedback");
    const t = translations.contact;

    const [serverError, setServerError] = useState<string | null>(null);
    const [sent, setSent] = useState(false);

    const form = useZodForm(contactSchema, { email: "", message: "", website: "" });
    const errors = form.formState.errors;

    const onSubmit = async (values: ContactValues) => {
        setServerError(null);
        try {
            await sendContactMessage(values);
            setSent(true);
        } catch (error: unknown) {
            setServerError(error instanceof Error ? error.message : "auth.unknown");
        }
    };

    return (
        <div className="flex min-h-svh flex-col">
            <Header></Header>
            <article className="typeset content-article flex w-full flex-1 flex-col px-4 pt-8 pb-8 md:px-10 md:pt-12 md:pb-12">
                <div aria-live="polite" className="mx-auto mb-16 w-full max-w-[65ch]">
                    <AnimatePresence initial={false} mode="wait">
                        <motion.div
                            key={sent ? "sent" : "form"}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0, transition: spring.moderate.exit }}
                            transition={spring.moderate}
                        >
                            <h1>{sent ? t.sentTitle : t.title}</h1>
                            <p className="mt-[var(--typeset-space-heading)]">{sent ? t.sentText : t.subtitle}</p>

                            {!sent && (
                                <form onSubmit={form.handleSubmit(onSubmit)} className="not-typeset mt-8 flex flex-col gap-6">
                                    {serverError && (
                                        <Alert variant="destructive">
                                            <AlertDescription>{rt(serverError)}</AlertDescription>
                                        </Alert>
                                    )}

                                    <Field>
                                        <FieldLabel htmlFor="contact-email">{t.email}</FieldLabel>
                                        <Input
                                            id="contact-email"
                                            autoComplete="email"
                                            placeholder="you@example.com"
                                            aria-invalid={!!errors.email}
                                            {...form.register("email")}
                                        ></Input>
                                        <FieldError errors={[errors.email && { message: rt(errors.email.message ?? "") }]}></FieldError>
                                    </Field>

                                    <Field>
                                        <FieldLabel htmlFor="contact-message">{t.message}</FieldLabel>
                                        <Textarea
                                            id="contact-message"
                                            rows={6}
                                            aria-invalid={!!errors.message}
                                            {...form.register("message")}
                                        ></Textarea>
                                        <FieldError errors={[errors.message && { message: rt(errors.message.message ?? "") }]}></FieldError>
                                    </Field>

                                    <div aria-hidden="true" className="absolute -left-[9999px]">
                                        <input tabIndex={-1} autoComplete="off" {...form.register("website")}></input>
                                    </div>

                                    <SubmitButton pending={form.formState.isSubmitting} pendingLabel={t.sending} className="w-auto self-start">
                                        {t.send}
                                    </SubmitButton>
                                </form>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>
                <SimpleFooter className="mt-auto"></SimpleFooter>
            </article>
        </div>
    );
}
