import { z } from "zod";

import { emailSchema } from "@/features/auth/auth.schemas";

export const boardIdSchema = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,35}$/, "Invalid board id.");

export const createBoardSchema = z.object({
    title: z.string()
        .trim()
        .min(1, "Please enter a title.")
        .max(100, "Title cannot exceed 100 characters."),
    description: z.string()
        .max(500, "Description cannot exceed 500 characters.")
        .optional()
});

// cap for editor stats
const MAX_COUNT = 10_000_000;

export const updateBoardSchema = z.object({
    title: z.string()
        .trim()
        .min(1, "Please enter a title.")
        .max(100, "Title cannot exceed 100 characters.")
        .optional(),
    description: z.string()
        .max(500, "Description cannot exceed 500 characters.")
        .optional(),
    wordCount: z.number().int().min(0).max(MAX_COUNT).optional(),
    characterCount: z.number().int().min(0).max(MAX_COUNT).optional()
}).refine(patch => Object.keys(patch).length > 0, "Nothing to update.");

export const roleSchema = z.enum(["editor", "viewer"]); // owner is not assignable

export const inviteSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(emailSchema),
    role: roleSchema
});

export const updateRoleSchema = z.object({
    role: roleSchema
});