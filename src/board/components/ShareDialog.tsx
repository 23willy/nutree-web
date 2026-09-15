"use client";

import {useState} from "react";

import { useRouter } from "next/navigation";

import { useSelf } from "@liveblocks/react/suspense";

import { useTranslation } from "@/core/settings/hooks/useTranslation";

import { AssignableRole, changeMemberRole, inviteMember, removeBoardMember, useMembers } from "@/board/hooks/useMembers";
import { BoardRole } from "@/board/types";
import { refreshBoards } from "@/board/hooks/useBoards";
import { inviteSchema, roleSchema } from "@/board/board.schemas";

import {
    DialogTrigger,
    DialogContent,
    DialogHeader,
    DialogDescription,
    DialogTitle,
    Dialog
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { Loader2, Share2, Trash2 } from "lucide-react";

const ROLE_OPTIONS: AssignableRole[] = ["editor", "viewer"];

type Props = { boardId: string, role: BoardRole };

export function ShareDialog({boardId, role}: Props) {

    const router = useRouter();
    const { t } = useTranslation("boards");
    const { rt } = useTranslation("feedback");
    const selfId = useSelf((me) => me.id);
    const { members, status, error, refresh } = useMembers(boardId);

    const [open, setOpen] = useState(false);
    const [email, setEmail] = useState("");
    const [inviteRole, setInviteRole] = useState<AssignableRole>("viewer");
    const [pending, setPending] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const isOwner = role === "owner";
    const isBusy = pending !== null;

    function handleOpenChange(next: boolean) {
        setOpen(next);
        setActionError(null);

        if (next) {
            void refresh();
        } else {
            void refreshBoards();
        }
    }

    // runs a mutation at a time, rl list after success
    async function run(key: string, action: () => Promise<unknown>) {
        if (isBusy)  {
            return;
        }

        setPending(key);
        setActionError(null);

        try {
            await action();
            await refresh();

        } catch (error) {
            setActionError(error instanceof Error ? error.message : "board.unknown");

        } finally {
            setPending(null);
        }
    }

    // validation via zod schema then call
    function handleInvite() {
        const parsed = inviteSchema.safeParse({ email, role: inviteRole });

        if (!parsed.success) {
            setActionError("board.invalid");
            return;
        }

        void run("invite", async () => {
            await inviteMember(boardId, parsed.data.email, parsed.data.role);
            setEmail("");
        });
    }

    async function handleLeave() {
        if (!selfId || isBusy) {
            return;
        }

        setPending(selfId);
        setActionError(null);

        try {
            await removeBoardMember(boardId, selfId);
            await refreshBoards();
            router.replace("/boards");
        } catch (error) {
            setActionError(error instanceof Error ? error.message : "board.unknown");
            setPending(null);
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button size="sm" variant="ghost" className="ml-auto shrink-0">
                    <Share2 className="size-4" strokeWidth={1.5} />
                    {t("share.button")}
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {t("share.title")}
                    </DialogTitle>

                    <DialogDescription>
                        {t("folders.sharedDesc")}
                    </DialogDescription>

                </DialogHeader>

                {isOwner && (
                    <form
                        className="flex flex-wrap gap-2"
                        onSubmit={(event) => {
                            event.preventDefault();
                            handleInvite();
                        }}
                    >
                        <Input
                            type="email"
                            placeholder={t("share.emailPlaceholder")}
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            disabled={isBusy}
                            className="h-8 min-w-0 flex-1 basis-48 text-sm">
                        </Input>
                        <RoleSelect value={inviteRole} onChange={setInviteRole} disabled={isBusy}></RoleSelect>
                        <Button type="submit" size="sm" disabled={!email.trim() || isBusy}>
                            {pending === "invite" ? <Loader2 className="size-3.5 animate-spin"></Loader2> : t("share.invite")}
                        </Button>
                    </form>
                )}

                {status === "error" ? (
                    <div className="flex flex-col items-center gap-3 py-6">
                        <p className="text-sm text-foreground/45">{rt(error ?? "board.unknown")}</p>
                        <Button size="sm" variant="outline" onClick={() => void refresh()}>
                            {t("folders.retry")}
                        </Button>
                    </div>
                ) : members.length === 0 ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-sm text-foreground/35">
                        <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
                        {t("share.loading")}
                    </div>
                ) : (
                    <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
                        {members.map((member) => (
                            <li key={member.userId} className="flex items-center gap-3 rounded-md px-2 py-1.5">
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm text-foreground/90">
                                        {member.name || member.email}
                                        {member.userId === selfId && ` ${t("share.you")}`}
                                    </p>
                                    <p className="truncate text-xs text-foreground/40">{member.email}</p>
                                </div>

                                {isOwner && member.role !== "owner" ? (
                                    <>
                                        <RoleSelect
                                            value={member.role}
                                            onChange={(next) => void run(member.userId, () => changeMemberRole(boardId, member.userId, next))}
                                            disabled={isBusy}
                                        />
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="size-8"
                                            aria-label={t("share.remove")}
                                            disabled={isBusy}
                                            onClick={() => void run(member.userId, () => removeBoardMember(boardId, member.userId))}
                                        >
                                            {pending === member.userId
                                                ? <Loader2 className="size-3.5 animate-spin" />
                                                : <Trash2 className="size-3.5" strokeWidth={1.5} />}
                                        </Button>
                                    </>
                                ) : (
                                    <span className="text-xs text-foreground/50">{t(`share.roles.${member.role}`)}</span>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {actionError && <p className="text-xs text-destructive">{rt(actionError)}</p>}

                {!isOwner && (
                    <Button size="sm" variant="outline" className="justify-self-start" disabled={isBusy} onClick={() => void handleLeave()}>
                        {pending === selfId ? <Loader2 className="size-3.5 animate-spin" /> : t("share.leave")}
                    </Button>
                )}

            </DialogContent>

        </Dialog>
    )
}

function RoleSelect({ value, onChange, disabled }: { value: AssignableRole; onChange: (role: AssignableRole) => void; disabled: boolean }) {
    const { t } = useTranslation("boards");

    return (
        <Select
            value={value}
            disabled={disabled}
            onValueChange={(next) => {
                const parsed = roleSchema.safeParse(next);
                if (parsed.success) onChange(parsed.data);
            }}
        >
            <SelectTrigger size="sm" className="w-28">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {ROLE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                        {t(`share.roles.${option}`)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}