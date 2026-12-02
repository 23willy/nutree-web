import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { buildContentGroups, readContentFolder } from "@/features/content/content.server";

// checks the content folder, then copies every file into its export folder named by its bucket file id
async function exportContent(folder: string): Promise<void> {
    const dir = resolve(folder);
    const files = await readContentFolder(dir);
    buildContentGroups(files);

    const out = join(dir, "export");
    await mkdir(out, { recursive: true });

    for (const file of files) {
        await writeFile(join(out, file.id + ".json"), file.text);
        console.log("exported  " + file.id + ".json");
    }

    spawn("explorer", [out], { detached: true, stdio: "ignore" }).unref();
}

const folder = process.argv[2] ?? "content.private";

exportContent(folder).catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
});
