// form schemata shared by the auth views
import { z } from "zod";

import { normalizeDisplayName } from "@/features/auth/utils/normalizeDisplayName";

export const emailSchema = z
    .email("Please enter a valid email address.")
    .max(50, "Please enter a valid email address.");

const newPasswordSchema = z.string()
    .min(8, "Password must be at least 8 characters.")
    .max(50, "Password cannot exceed 50 characters.");

export const loginSchema = z.object({
    email: emailSchema,
    password: z.string()
        .min(1, "Please enter a password.")
        .max(50, "Password cannot exceed 50 characters."),
});

export const registerSchema = z.object({
    email: emailSchema,
    password: newPasswordSchema
})

// bounds the raw input so normalizing never runs over an unbounded string; a name that is legitimately
// this long fails the real limit below either way.
const RAW_NAME_LIMIT = 200;

export const changeNameSchema = z.object({
    name: z.string()
        .max(RAW_NAME_LIMIT, "Name cannot exceed 50 characters.")
        .transform(normalizeDisplayName)
        .pipe(
            z.string()
                .min(1, "Please enter a name.")
                .max(50, "Name cannot exceed 50 characters.")
        ),
})

export const changePasswordSchema = z.object({
    currentPassword: z.string()
        .min(1, "Please enter your current password.")
        .max(50, "Password cannot exceed 50 characters."),
    newPassword: newPasswordSchema
})

export const forgotPasswordSchema = z.object({
    email: emailSchema,
})

export const resetPasswordSchema = z.object({
    password: newPasswordSchema,
    confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match."
})

// the recovery link carries the identifiers appwrite needs, so this is the wire body rather than a form.
export const confirmRecoverySchema = z.object({
    userId: z.string().min(1),
    secret: z.string().min(1),
    password: newPasswordSchema
})

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ChangeNameValues = z.infer<typeof changeNameSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
