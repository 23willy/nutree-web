import { z } from "zod";

const emailSchema = z
    .email("Please enter a valid email address.")
    .max(50, "Please enter a valid email address.");

export const loginSchema = z.object({
    email: emailSchema,
    password: z.string()
        .min(1, "Please enter a password.")
        .max(50, "Password cannot exceed 50 characters."),
});

export const registerSchema = z.object({
    email: emailSchema,
    password: z.string()
        .min(8, "Password must be at least 8 characters.")
        .max(50, "Password cannot exceed 50 characters."),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;