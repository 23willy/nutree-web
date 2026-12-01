import {ParsedRecipe} from "@/features/recipe/types/recipeExport";
import {HocuspocusProvider} from "@hocuspocus/provider";
import {buildDocumentId} from "@/features/board/utils/documentId";
import {COLLABORATION_SOCKET_URL, fetchCollaborationToken, BOARD_MAP, PENDING_IMPORT} from "@/features/board/hocuspocus/client";

const IMPORT_TIMEOUT  = 10_000;

export async function importRecipe(boardId: string, recipe: ParsedRecipe): Promise<void>  {
    const provider = new HocuspocusProvider({
        url: COLLABORATION_SOCKET_URL,
        name: buildDocumentId(boardId),
        awareness: null,
        token: async () => (await fetchCollaborationToken()).token,
    });

    let timeout: ReturnType<typeof setTimeout> | undefined;

    try {
        await new Promise<void>((resolve, reject) => {
            let sent = false;

            timeout = setTimeout(() => reject(new Error("[collaboration - import] timed out")), IMPORT_TIMEOUT);

            provider.on("authenticationFailed", ({ reason }: { reason: string }) => reject(new Error(reason)));
            provider.on("synced", () => {
                if (!sent) {
                    sent = true;
                    provider.document.getMap<string>(BOARD_MAP).set(PENDING_IMPORT, JSON.stringify(recipe));
                }
            });
            provider.on("unsyncedChanges", ({ number }: { number: number }) => {
                if (sent && number === 0) {
                    resolve();
                }
            });
        })
    } finally {
        clearTimeout(timeout);
        provider.destroy();
        provider.document.destroy();
    }
}