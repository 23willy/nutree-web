"use client";

import { Client, Account, TablesDB } from "appwrite";
import { env } from "@/lib/env";

const client = new Client();

client
    .setEndpoint(env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
    .setProject(env.NEXT_PUBLIC_APPWRITE_PROJECT_ID);

export const account = new Account(client);
export const tablesDB = new TablesDB(client);
export { ID } from "appwrite";