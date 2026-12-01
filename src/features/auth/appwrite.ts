"use client";

import { Client, Account } from "appwrite";
import { env } from "@/features/auth/env";

const client = new Client();

client
    .setEndpoint(env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
    .setProject(env.NEXT_PUBLIC_APPWRITE_PROJECT_ID);

export const account = new Account(client);
export { ID } from "appwrite";