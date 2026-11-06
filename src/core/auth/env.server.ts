import { z } from "zod";

const serverEnvSchema = z.object({
    APPWRITE_AUTH_KEY: z.string().min(1),
    APPWRITE_DATA_KEY: z.string().min(1),
    APPWRITE_DATABASE_ID: z.string().min(1),
    APPWRITE_BOARDS_TABLE_ID: z.string().min(1),
    APPWRITE_BOARD_MEMBERS_TABLE_ID: z.string().min(1),
    APPWRITE_BOARD_INVITES_TABLE_ID: z.string().min(1),
    APPWRITE_BOARD_DOCUMENTS_TABLE_ID: z.string().min(1),
    COLLABORATION_URL: z.url(),
    COLLABORATION_INTERNAL_SECRET: z.string().min(1),
    LIVEBLOCKS_SECRET_KEY: z.string().min(1).startsWith("sk_")
})

const parsed = serverEnvSchema.safeParse({
    APPWRITE_AUTH_KEY: process.env.APPWRITE_AUTH_KEY,
    APPWRITE_DATA_KEY: process.env.APPWRITE_DATA_KEY,
    APPWRITE_DATABASE_ID: process.env.APPWRITE_DATABASE_ID,
    APPWRITE_BOARDS_TABLE_ID: process.env.APPWRITE_BOARDS_TABLE_ID,
    APPWRITE_BOARD_MEMBERS_TABLE_ID: process.env.APPWRITE_BOARD_MEMBERS_TABLE_ID,
    APPWRITE_BOARD_INVITES_TABLE_ID: process.env.APPWRITE_BOARD_INVITES_TABLE_ID,
    APPWRITE_BOARD_DOCUMENTS_TABLE_ID: process.env.APPWRITE_BOARD_DOCUMENTS_TABLE_ID,
    COLLABORATION_URL: process.env.COLLABORATION_URL,
    COLLABORATION_INTERNAL_SECRET: process.env.COLLABORATION_INTERNAL_SECRET,
    LIVEBLOCKS_SECRET_KEY: process.env.LIVEBLOCKS_SECRET_KEY
})

if (!parsed.success) {
    const missing = parsed.error.issues
        .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
        .join("\n");
    throw new Error(`Missing required server environment variables:\n${missing}`);
}

export const serverEnv = parsed.data;