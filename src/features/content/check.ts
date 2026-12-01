import { resolve } from "node:path";
import { buildContentGroups, readContentFolder } from "@/features/content/content.server";

const APPWRITE_FILE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;

async function check(folder: string) {
    const files = await readContentFolder(resolve(folder));
    const groups = buildContentGroups(files);

    for (const file of files) {
        if (!APPWRITE_FILE_ID.test(file.id)) {
            throw new Error(file.label + ": " + file.id + " can't be a bucket file id (max 36 chars, only a-z A-Z 0-9 . - _)");
        }
    }

    for (const group of groups) {
        for (const page of group.pages) {
            console.log("ok  " + group.name + "/" + page.slug + "  " + Object.keys(page.text).join(", "));
        }
    }

    console.log("");
    console.log("bucket file ids:");
    for (const file of files) console.log("  " + file.id + "  <-  " + file.label);
}

const folder = process.argv[2] ?? "content.private";

check(folder).catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
});
