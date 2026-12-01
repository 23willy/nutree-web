"use client";

import { useEffect, useState } from "react";

import { Mail } from "lucide-react";

import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { errorKey, refreshBoards } from "@/features/board/hooks/useBoards";
import { ReceivedInvite } from "@/features/board/types";

// pending invites above the boards
export function ReceivedInvites() {
    const { t } = useTranslation("boards");
    const { rt } = useTranslation("feedback");
    const [invites, setInvites] = useState<ReceivedInvite[]>([]);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let active = true;

        fetch("/api/board/invites").then(async (response) => {
            if (active && response.ok) setInvites(await response.json());
        }).catch(() => undefined);

        return () => { active = false; };
    }, []);

    async function act(action: () => Promise<void>, success: string) {
        setBusy(true);

        try {
            await action();
            toast.success(success);
        } catch (error) {
            toast.error(rt(error instanceof Error ? error.message : "board.unknown"));
        } finally {
            setBusy(false);
        }
    }

    // POST accepts, DELETE declines
    function answer(invite: ReceivedInvite, accept: boolean) {
        void act(async () => {
            const response = await fetch(`/api/board/invites/${invite.id}`, { method: accept ? "POST" : "DELETE" });

            if (!response.ok) {
                throw new Error(await errorKey(response));
            }

            setInvites((prev) => prev.filter((item) => item.id !== invite.id));

            if (accept) {
                await refreshBoards();
            }
        }, accept ? t("invites.accepted", { title: invite.title }) : t("invites.declined"));
    }

    if (invites.length === 0) {
        return null;
    }

    return (
        <ul className="flex flex-col gap-2">
            {invites.map((invite) => (
                <li key={invite.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-0 px-4 py-3 text-sm text-foreground">
                    <span className="inline-flex min-w-0 items-center gap-2">
                        <Mail className="size-4 shrink-0" strokeWidth={1.5} />
                        {t("invites.received", { from: invite.from, title: invite.title, role: t(`access.roles.${invite.role}`) })}
                    </span>
                    <span className="flex gap-2">
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => answer(invite, false)}>{t("invites.decline")}</Button>
                        <Button size="sm" disabled={busy} onClick={() => answer(invite, true)}>{t("invites.accept")}</Button>
                    </span>
                </li>
            ))}
        </ul>
    );
}
