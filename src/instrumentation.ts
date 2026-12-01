const SOCKET_FALLBACK = "ws://localhost:1234";

export function register(): void {
    if (process.env.NEXT_RUNTIME !== "nodejs") {
        return;
    }

    const contentSource = process.env.CONTENT_SOURCE;

    if (contentSource === "bucket") {
        console.log("[nutree] content: appwrite bucket " + process.env.APPWRITE_CONTENT_BUCKET_ID);
    } else if (contentSource === "local") {
        console.log("[nutree] content: local example files in src/content");
    } else {
        console.error("[nutree] CONTENT_SOURCE=\"" + contentSource + "\" must be local or bucket");
    }

    const documentHost = process.env.NEXT_PUBLIC_COLLABORATION ?? "liveblocks";

    if (documentHost !== "liveblocks" && documentHost !== "hocuspocus") {
        console.warn(`[nutree] NEXT_PUBLIC_COLLABORATION="${documentHost}" is unknown, falling back to liveblocks`);
    }

    if (documentHost !== "hocuspocus") {
        console.log("[nutree] document host: liveblocks");
        return;
    }

    const socketUrl = process.env.NEXT_PUBLIC_COLLABORATION_SOCKET_URL ?? SOCKET_FALLBACK;

    console.log(`[nutree] document host: hocuspocus, browsers connect to ${socketUrl}`);

    if (process.env.NODE_ENV === "production" && socketUrl.startsWith("ws://")) {
        console.warn("[nutree] https pages block ws://, set NEXT_PUBLIC_COLLABORATION_SOCKET_URL to a wss:// url and rebuild");
    }
}