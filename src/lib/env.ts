import { z } from "zod";

const publicEnvSchema = z.object({
    NEXT_PUBLIC_APPWRITE_ENDPOINT: z.string().min(1),
    NEXT_PUBLIC_APPWRITE_PROJECT_ID: z.string().min(1),
});

const publicParsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_APPWRITE_ENDPOINT: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT,
    NEXT_PUBLIC_APPWRITE_PROJECT_ID: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID,
});

if (!publicParsed.success) {
    const missing = publicParsed.error.issues
        .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
        .join("\n");
    throw new Error(`Missing required environment variables:\n${missing}`);
}

export const env = publicParsed.data;
