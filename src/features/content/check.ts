import { resolve } from "node:path";
import { buildContentGroups, readContentFolder } from "@/features/content/content.server";

async function check(folder: string) {
    const files = await readContentFolder(resolve(folder));
    const groups = buildContentGroups(files);

    for (const group of groups) {
        for (const page of group.pages) {
            console.log("ok  " + group.name + "/" + page.slug + "  " + Object.keys(page.text).join(", "));
        }
    }

    console.log("");
    console.log("bucket file names:");
    for (const file of files) console.log("  " + file.id + ".json  <-  " + file.label);
}

const folder = process.argv[2] ?? "content.private";

check(folder).catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
});
