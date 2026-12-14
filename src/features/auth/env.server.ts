import { z } from "zod";

const isHocuspocus = process.env.NEXT_PUBLIC_COLLABORATION === "hocuspocus";
const isBucketContent = process.env.CONTENT_SOURCE === "bucket";

const serverEnvSchema = z.object({
    APPWRITE_AUTH_KEY: z.string().min(1),
    APPWRITE_DATA_KEY: z.string().min(1),
    APPWRITE_DATABASE_ID: z.string().min(1),
    APPWRITE_BOARDS_TABLE_ID: z.string().min(1),
    APPWRITE_BOARD_MEMBERS_TABLE_ID: z.string().min(1),
    APPWRITE_BOARD_INVITES_TABLE_ID: z.string().min(1),
    APPWRITE_BOARD_DOCUMENTS_TABLE_ID: isHocuspocus ? z.string().min(1) : z.string().optional(),
    COLLABORATION_URL: isHocuspocus ? z.url() : z.url().optional(),
    COLLABORATION_INTERNAL_SECRET: isHocuspocus ? z.string().min(1) : z.string().optional(),
    LIVEBLOCKS_SECRET_KEY: isHocuspocus ? z.string().optional() : z.string().min(1).startsWith("sk_"),
    AHASEND_API_KEY: z.string().startsWith("aha-sk-").optional(),
    AHASEND_ACCOUNT_ID: z.uuid().optional(),
    CONTACT_EMAIL: z.email().optional(),
    APP_URL: z.url(),
    CONTENT_SOURCE: z.enum(["local", "bucket"]),
    APPWRITE_CONTENT_BUCKET_ID: isBucketContent ? z.string().min(1) : z.string().optional(),
    APPWRITE_WEBHOOK_SECRET: z.string().min(1)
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
    LIVEBLOCKS_SECRET_KEY: process.env.LIVEBLOCKS_SECRET_KEY,
    AHASEND_API_KEY: process.env.AHASEND_API_KEY,
    AHASEND_ACCOUNT_ID: process.env.AHASEND_ACCOUNT_ID,
    CONTACT_EMAIL: process.env.CONTACT_EMAIL,
    APP_URL: process.env.APP_URL,
    CONTENT_SOURCE: process.env.CONTENT_SOURCE,
    APPWRITE_CONTENT_BUCKET_ID: process.env.APPWRITE_CONTENT_BUCKET_ID,
    APPWRITE_WEBHOOK_SECRET: process.env.APPWRITE_WEBHOOK_SECRET
})

if (!parsed.success) {
    const missing = parsed.error.issues
        .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
        .join("\n");
    throw new Error(`Missing required server environment variables:\n${missing}`);
}

export const serverEnv = parsed.data;