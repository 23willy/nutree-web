import { basename } from "node:path";
import { Query, type Models, type Storage } from "node-appwrite";
import { createServerStorage } from "@/features/auth/appwrite.server";
import { serverEnv } from "@/features/auth/env.server";
import type { ContentFile } from "@/features/content/content.server";

// appwrite parses json files itself, so the download is either raw bytes or the parsed object
async function readBucketFile(storage: Storage, bucketId: string, file: Models.File): Promise<ContentFile> {
    const download: unknown = await storage.getFileDownload({ bucketId, fileId: file.$id });
    const text = download instanceof ArrayBuffer ? new TextDecoder().decode(download) : JSON.stringify(download);
    return { id: basename(file.name, ".json"), label: "bucket file " + file.name, text: text };
}

export async function readContentBucket(): Promise<ContentFile[]> {
    const bucketId = serverEnv.APPWRITE_CONTENT_BUCKET_ID;
    if (!bucketId) throw new Error("APPWRITE_CONTENT_BUCKET_ID is not set");

    const storage = createServerStorage();
    const list = await storage.listFiles({ bucketId, queries: [Query.limit(100)] });

    return Promise.all(list.files.map((file) => readBucketFile(storage, bucketId, file)));
}
