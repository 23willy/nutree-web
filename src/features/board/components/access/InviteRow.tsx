import { useState } from "react";

import { UserPlus } from "lucide-react";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { AssignableRole } from "@/features/board/types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { AccessError, AccessRow } from "./AccessRow";
import { RoleSelect } from "./RoleSelect";
import { StableLabel } from "./StableLabel";

type Props = {
    busy: boolean;
    pending: boolean;
    error?: string;
    atLimit: boolean;
    onInvite: (email: string, role: AssignableRole) => Promise<boolean>;
};

export function InviteRow({ busy, pending, error, atLimit, onInvite }: Props) {
    const { t } = useTranslation("boards");

    const [email, setEmail] = useState("");
    const [role, setRole] = useState<AssignableRole>("viewer");

    async function submit() {
        if (await onInvite(email, role)) {
            setEmail("");
        }
    }

    return (
        <AccessRow icon={<UserPlus className="size-4" />} label={t("access.invite.label")} description={t("access.invite.description")}>
            <form
                noValidate
                className="flex flex-col gap-1.5"
                onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                }}
            >
                <div className="flex flex-wrap gap-2">
                    <Input
                        type="email"
                        autoComplete="off"
                        aria-label={t("access.invite.placeholder")}
                        placeholder={t("access.invite.placeholder")}
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        disabled={busy || atLimit}
                        className="h-8 min-w-0 flex-1 basis-40 text-sm"
                    />
                    <RoleSelect value={role} onChange={setRole} disabled={busy || atLimit} label={t("access.roleLabel")} />
                    <Button type="submit" size="sm" className="h-8" disabled={!email.trim() || busy || atLimit} aria-busy={pending}>
                        <StableLabel labels={[t("access.invite.submit")]} pending={pending} />
                    </Button>
                </div>
                {atLimit && <p className="text-xs text-muted-foreground">{t("access.invite.limit")}</p>}
                <AccessError error={error} />
            </form>
        </AccessRow>
    );
}
