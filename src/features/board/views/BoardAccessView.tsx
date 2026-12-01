"use client";

import { useState } from "react";

import { useSelfId } from "@/features/board/collaboration.client";
import { ToolbarButton } from "@/features/board/components/ToolbarPopoverButton";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { useBoardAccess } from "@/features/board/hooks/useBoardAccess";
import { BoardDetails } from "@/features/board/hooks/useBoards";
import { useConfirmClick } from "@/features/board/hooks/useConfirmClick";
import { SlidersIcon } from "@/features/board/icons";
import { BoardRole, MAX_MEMBERS } from "@/features/board/types";

import { AccessGroup } from "@/features/board/components/access/AccessGroup";
import { BoardDetailsRow } from "@/features/board/components/access/BoardDetailsRow";
import { DeleteBoardRow } from "@/features/board/components/access/DeleteBoardRow";
import { InviteRow } from "@/features/board/components/access/InviteRow";
import { MembersRow } from "@/features/board/components/access/MembersRow";
import { YourAccessRow } from "@/features/board/components/access/YourAccessRow";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

type Props = BoardDetails & { boardId: string; role: BoardRole };

// people and board management of one board, sections depend on the own role
export function BoardAccessView({ boardId, role, title, description }: Props) {
    const { t } = useTranslation("boards");
    const selfId = useSelfId();

    const isOwner = role === "owner";

    const access = useBoardAccess(boardId, selfId, { title, description }, isOwner);
    const { armed, confirmClick, disarm } = useConfirmClick();

    const [open, setOpen] = useState(false);

    const busy = access.pending !== null;

    function handleOpenChange(next: boolean) {
        setOpen(next);
        disarm();

        if (next) {
            access.open();
        } else {
            access.close();
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <ToolbarButton name={t("access.tooltip")} icon={<SlidersIcon style={{ width: "18px" }} />}>
                    {t("access.button")}
                </ToolbarButton>
            </DialogTrigger>

            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t("access.title")}</DialogTitle>
                    <DialogDescription>
                        <span className="font-medium text-foreground">{access.details.title}</span>
                        {" · "}
                        {t("access.description")}
                    </DialogDescription>
                </DialogHeader>

                <div className="-mx-2 max-h-[min(30rem,calc(100svh-14rem))] overflow-y-auto">
                    <AccessGroup heading={t("access.people.heading")}>
                        {isOwner && (
                            <InviteRow
                                busy={busy}
                                pending={access.pending === "invite"}
                                error={access.errors.invite}
                                atLimit={access.members.length + access.invites.length >= MAX_MEMBERS}
                                onInvite={access.invite}
                            />
                        )}

                        <MembersRow
                            members={access.members}
                            invites={access.invites}
                            status={access.status}
                            loadError={access.loadError}
                            selfId={selfId}
                            canManage={isOwner}
                            pending={access.pending}
                            armed={armed}
                            errors={access.errors}
                            onReload={() => void access.reload()}
                            onRoleChange={(member, next) => {
                                disarm();
                                void access.changeRole(member, next);
                            }}
                            onRemove={(member) => {
                                if (confirmClick(member.userId)) {
                                    void access.remove(member);
                                }
                            }}
                            onRevoke={(invite) => {
                                if (confirmClick(invite.$id)) {
                                    void access.revoke(invite);
                                }
                            }}
                        />

                        {!isOwner && (
                            <YourAccessRow
                                role={role}
                                busy={busy}
                                pending={access.pending === "leave"}
                                armed={armed === "leave"}
                                error={access.errors.leave}
                                onLeave={() => {
                                    if (confirmClick("leave")) {
                                        void access.leave();
                                    }
                                }}
                            />
                        )}
                    </AccessGroup>

                    {isOwner && (
                        <>
                            <Separator className="my-1" />

                            <AccessGroup heading={t("access.board.heading")}>
                                <BoardDetailsRow
                                    details={access.details}
                                    busy={busy}
                                    pending={access.pending === "details"}
                                    error={access.errors.details}
                                    onSave={access.saveDetails}
                                />

                                <DeleteBoardRow
                                    busy={busy}
                                    pending={access.pending === "delete"}
                                    armed={armed === "delete"}
                                    error={access.errors.delete}
                                    onDelete={() => {
                                        if (confirmClick("delete")) {
                                            void access.removeBoard();
                                        }
                                    }}
                                />
                            </AccessGroup>
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
