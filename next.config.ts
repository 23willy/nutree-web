import type { NextConfig } from "next";
import { execSync } from "child_process";
import { readFileSync } from "fs";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));

let gitSHA = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "";
if (!gitSHA) {
    try {
        gitSHA = execSync("git rev-parse --short HEAD").toString().trim();
    } catch {}
}

const buildDate = new Date();
const formattedBuildDate = buildDate.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", timeZone: "UTC",
}).replace(",", "");

const nextConfig: NextConfig = {
    env: {
        NEXT_PUBLIC_APP_VERSION: pkg.version,
        NEXT_PUBLIC_GIT_COMMIT_SHA: gitSHA || "unknown",
        NEXT_PUBLIC_BUILD_DATE: formattedBuildDate,
    }
};

export default nextConfig;