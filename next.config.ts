import type { NextConfig } from "next";
import { readFileSync } from "fs";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));

const buildDate = new Date();
const formattedBuildDate = buildDate.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", timeZoneName: "short",
}).replace(",", "");

// Extract just the origin from the Appwrite endpoint env var
const appwriteOrigin = (() => {
    try {
        return new URL(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "").origin;
    } catch {
        return "";
    }
})();

const collaborationSocketOrigin = (() => {
    if (process.env.NEXT_PUBLIC_COLLABORATION !== "hocuspocus") {
        return "";
    }

    try {
        return new URL(process.env.NEXT_PUBLIC_COLLABORATION_SOCKET_URL ?? "ws://localhost:1234").origin;
    } catch {
        return "";
    }
})();

// next/font/google inlines fonts via fonts.gstatic.com / fonts.googleapis.com.
// MapLibre GL fetches tile styles + tiles from Carto CDN.
// 'unsafe-inline' for script/style is required by Next.js without a nonce setup — a
// nonce-based policy (via proxy) would be the next hardening step.
// 'unsafe-eval' is required by React in development mode only (callstack reconstruction).
const isDev = process.env.NODE_ENV === "development";
const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' fonts.gstatic.com",
    [
        "connect-src 'self'",
        appwriteOrigin,
        "https://accounts.google.com",
        "https://generativelanguage.googleapis.com",
        "https://openrouter.ai",
        "https://*.cartocdn.com",
        "https://*.openstreetmap.org",
        "https://api.liveblocks.io",
        "wss://api.liveblocks.io",
        collaborationSocketOrigin,
    ].filter(Boolean).join(" "),
    "img-src 'self' data: blob: https://*.cartocdn.com https://*.openstreetmap.org https://cdn.pixabay.com",
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
    env: {
        NEXT_PUBLIC_APP_VERSION: pkg.version,
        NEXT_PUBLIC_BUILD_DATE: formattedBuildDate,
    },
    experimental: {
        agentUpgrade: "security",
    },
    images: {
        remotePatterns: [
            { protocol: "https", hostname: "cdn.pixabay.com" },
        ],
    },
    async headers() {
        return [
            {
                source: "/(.*)",
                headers: [
                    { key: "Content-Security-Policy", value: csp },
                    { key: "X-Frame-Options", value: "DENY" },
                    { key: "X-Content-Type-Options", value: "nosniff" },
                    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
                ],
            },
        ];
    },
};

export default nextConfig;