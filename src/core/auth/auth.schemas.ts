// form schemata shared by the auth views
import { z } from "zod";

const emailSchema = z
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

export const changeNameSchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Please enter a name.")
        .max(50, "Name cannot exceed 50 characters."),
})

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, "Please enter your current password."),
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

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ChangeNameValues = z.infer<typeof changeNameSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
