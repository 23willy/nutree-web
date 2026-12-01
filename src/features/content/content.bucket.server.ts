import { Query, type Storage } from "node-appwrite";
import { createServerStorage } from "@/features/auth/appwrite.server";
import { serverEnv } from "@/features/auth/env.server";
import type { ContentFile } from "@/features/content/content.server";

async function readBucketFile(storage: Storage, bucketId: string, fileId: string): Promise<ContentFile> {
    const bytes = await storage.getFileDownload({ bucketId, fileId });
    return { id: fileId, label: "bucket file " + fileId, text: new TextDecoder().decode(bytes) };
}

export async function readContentBucket(): Promise<ContentFile[]> {
    const bucketId = serverEnv.APPWRITE_CONTENT_BUCKET_ID;
    if (!bucketId) throw new Error("APPWRITE_CONTENT_BUCKET_ID is not set");

    const storage = createServerStorage();
    const list = await storage.listFiles({ bucketId, queries: [Query.limit(100)] });

    return Promise.all(list.files.map((file) => readBucketFile(storage, bucketId, file.$id)));
}
