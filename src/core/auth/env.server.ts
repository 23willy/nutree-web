import { z } from "zod";

const serverEnvSchema = z.object({
    APPWRITE_API_KEY: z.string().min(1),
    LIVEBLOCKS_SECRET_KEY: z.string().min(1).startsWith("sk_")
})

const parsed = serverEnvSchema.safeParse({
    APPWRITE_API_KEY: process.env.APPWRITE_API_KEY,
    LIVEBLOCKS_SECRET_KEY: process.env.LIVEBLOCKS_SECRET_KEY
})

if (!parsed.success) {
    const missing = parsed.error.issues
        .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
        .join("\n");
    throw new Error(`Missing required server environment variables:\n${missing}`);
}

export const serverEnv = parsed.data;