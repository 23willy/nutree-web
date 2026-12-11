import { z } from "zod";

export const contactSchema = z.object({
    email: z.email("auth.invalid_email").max(50, "auth.invalid_email"),
    message: z.string().trim().min(10, "contact.message_short").max(2000, "contact.message_long"),
    website: z.string().optional()
});

export type ContactValues = z.infer<typeof contactSchema>;
