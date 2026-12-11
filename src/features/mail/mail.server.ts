import { serverEnv } from "@/features/auth/env.server";

export type Mail = {
    to: string;
    subject: string;
    text: string;
    html: string;
    replyTo?: string;
}

type MessageResult = {
    status: "queued" | "scheduled" | "error";
}

type CreateMessageResponse = {
    data: MessageResult[];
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
        reply_to: mail.replyTo ? { email: mail.replyTo } : undefined,
        sandbox: process.env.NODE_ENV !== "production",
    }
}

// replaces email addresses with a placeholder
function withoutEmails(text: string): string {
    return text.replace(/[^\s@"]+@[^\s@"]+/g, "[email]");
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
            console.error("[mail] service answered " + response.status + ": " + withoutEmails(await response.text()));
            return false;
        }

        const result: CreateMessageResponse = await response.json();
        return result.data.every((message) => message.status !== "error");

    } catch (error) {
        console.error("[mail] sending mail failed:", error);
        return false;
    }
}