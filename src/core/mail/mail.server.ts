import { serverEnv } from "@/core/auth/env.server";

export type Mail = {
    to: string;
    subject: string;
    text: string;
    html: string;
}

type MessageResult = {
    status: "queued" | "scheduled" | "error";
}

type CreateMessageResponse = {
    data: MessageResult[];
}

// replaces html special characters with html entities
export function escapeHtml(text: string): string {
    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll("\"", "&quot;");
}

function messageBody(mail: Mail) {
    return {
        from: {
            email: "noreply@nutree.life", name: "nutree"
        },
        recipients: [
            {
                email: mail.to
            }
        ],
        subject: mail.subject,
        html_content: mail.html,
        text_content: mail.text,
        sandbox: process.env.NODE_ENV !== "production",
    }
}

// sends mail, return: if recipient was accepted
export async function sendMail(mail: Mail): Promise<boolean> {
    const apiKey = serverEnv.AHASEND_API_KEY;
    const accountId = serverEnv.AHASEND_ACCOUNT_ID;

    if (!accountId || !apiKey) {
        return false;
    }

    try {
        const response = await fetch("https://api.ahasend.com/v2/accounts/" + accountId + "/messages", {
            method: "POST",
            headers: {
                "Authorization": "Bearer " + apiKey,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(messageBody(mail)),
            signal: AbortSignal.timeout(10_000)
        });

        if (!response.ok) {
            console.error("[mail] service answered " + response.status + ": " + await response.text());
            return false;
        }

        const result: CreateMessageResponse = await response.json();
        return result.data.every((message) => message.status !== "error");

    } catch (error) {
        console.error("[mail] sending mail failed:", error);
        return false;
    }
}