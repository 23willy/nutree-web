"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import AuthCard from "@/features/auth/components/AuthCard";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { errorKey } from "@/features/board/hooks/useBoards";
import { ReceivedInvite } from "@/features/board/types";

type Props = {
    invite: ReceivedInvite | null;
    token: string | null;
    signedIn: boolean;
};

export function InviteView({ invite, token, signedIn }: Props) {
    const { t } = useTranslation("boards");

    return (
        <AuthCard title={t("invitePage.title")} subtitle={t("invitePage.subtitle")}>
            {invite ? <PendingInvite invite={invite} token={token} signedIn={signedIn} /> : <InvalidInvite />}
        </AuthCard>
    );
}

function InvalidInvite() {
    const { t } = useTranslation("boards");

    return (
        <>
            <div className="px-8 pt-6 flex flex-col gap-2">
                <h1 className="text-base font-semibold text-foreground">{t("invitePage.invalidTitle")}</h1>
                <p className="text-sm text-muted-foreground">{t("invitePage.invalidDescription")}</p>
            </div>

            <div className="px-8 pb-8 mt-6 flex flex-col gap-3">
                <Button asChild>
                    <Link href="/boards">{t("invitePage.toBoards")}</Link>
                </Button>
            </div>
        </>
    );
}

function PendingInvite({ invite, token, signedIn }: Props & { invite: ReceivedInvite }) {
    const { t } = useTranslation("boards");

    const role = t("access.roles." + invite.role);

    return (
        <>
            <div className="px-8 pt-6 flex flex-col gap-2">
                <h1 className="text-base font-semibold text-foreground">{invite.title}</h1>
                <p className="text-sm text-muted-foreground">
                    {t("invitePage.description", { from: invite.from, title: invite.title, role })}
                </p>
                {!signedIn && <p className="text-sm text-muted-foreground">{t("invitePage.signedOut")}</p>}
            </div>

            <div className="px-8 pb-8 mt-6 flex flex-col gap-3">
                {signedIn ? <AnswerButtons invite={invite} token={token} /> : <SignInLinks inviteId={invite.id} token={token} />}
            </div>
        </>
    );
}

function AnswerButtons({ invite, token }: { invite: ReceivedInvite; token: string | null }) {
    const { t } = useTranslation("boards");
    const { rt } = useTranslation("feedback");
    const router = useRouter();
    const [busy, setBusy] = useState(false);

    // POST accepts, DELETE declines; busy stays on after success because the page navigates away
    async function answer(accept: boolean) {
        setBusy(true);

        try {
            const response = await fetch("/api/board/invites/" + invite.id, {
                method: accept ? "POST" : "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token })
            });

            if (!response.ok) {
                throw new Error(await errorKey(response));
            }

            if (accept) {
                const { boardId } = await response.json();
                toast.success(t("invites.accepted", { title: invite.title }));
                router.push("/board?document=" + boardId);
            } else {
                toast.success(t("invites.declined"));
                router.push("/boards");
            }
        } catch (error) {
            toast.error(rt(error instanceof Error ? error.message : "board.unknown"));
            setBusy(false);
        }
    }

    return (
        <>
            <Button disabled={busy} onClick={() => answer(true)}>{t("invites.accept")}</Button>
            <Button variant="ghost" disabled={busy} onClick={() => answer(false)}>{t("invites.decline")}</Button>
        </>
    );
}

function SignInLinks({ inviteId, token }: { inviteId: string; token: string | null }) {
    const { t } = useTranslation("boards");

    const invitePath = token ? "/invite/" + inviteId + "?token=" + token : "/invite/" + inviteId;
    const next = "?next=" + encodeURIComponent(invitePath);

    return (
        <>
            <Button asChild>
                <Link href={"/login" + next}>{t("invitePage.login")}</Link>
            </Button>
            <Button asChild variant="outline">
                <Link href={"/register" + next}>{t("invitePage.register")}</Link>
            </Button>
        </>
    );
}
