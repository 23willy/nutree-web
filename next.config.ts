import type { NextConfig } from "next";
import { execSync } from "child_process";
import { readFileSync } from "fs";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));

let gitSHA = "unknown";
try {
    gitSHA = execSync("git rev-parse --short HEAD").toString().trim();
} catch {}

const nextConfig: NextConfig = {
    env: {
        NEXT_PUBLIC_APP_VERSION: pkg.version,
        NEXT_PUBLIC_GIT_COMMIT_SHA: gitSHA,
        NEXT_PUBLIC_BUILD_DATE: new Date().toISOString(),
    }
};

export default nextConfig;