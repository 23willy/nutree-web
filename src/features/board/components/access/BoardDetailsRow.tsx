import { useState } from "react";

import { Pencil } from "lucide-react";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { BoardDetails } from "@/features/board/hooks/useBoards";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { AccessError, AccessRow } from "./AccessRow";
import { StableLabel } from "./StableLabel";

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 500;

type Props = {
    details: BoardDetails;
    busy: boolean;
    pending: boolean;
    error?: string;
    onSave: (details: BoardDetails) => Promise<boolean>;
};

export function BoardDetailsRow({ details, busy, pending, error, onSave }: Props) {
    const { t } = useTranslation("boards");

    const [title, setTitle] = useState(details.title);
    const [description, setDescription] = useState(details.description);

    const next = { title: title.trim(), description: description.trim() };
    const dirty = next.title !== details.title || next.description !== details.description;

    async function submit() {
        if (await onSave(next)) {
            setTitle(next.title);
            setDescription(next.description);
        }
    }

    return (
        <AccessRow icon={<Pencil className="size-4" />} label={t("access.details.label")} description={t("access.details.description")}>
            <form
                className="flex flex-col gap-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                }}
            >
                <div className="flex flex-col gap-1">
                    <Input
                        aria-label={t("access.details.titlePlaceholder")}
                        placeholder={t("access.details.titlePlaceholder")}
                        value={title}
                        maxLength={TITLE_MAX}
                        onChange={(event) => setTitle(event.target.value)}
                        disabled={busy}
                        className="h-8 text-sm"
                    />
                    <CharCount value={title.length} max={TITLE_MAX} />
                </div>
                <div className="flex flex-col gap-1">
                    <Textarea
                        aria-label={t("access.details.descriptionPlaceholder")}
                        placeholder={t("access.details.descriptionPlaceholder")}
                        value={description}
                        maxLength={DESCRIPTION_MAX}
                        onChange={(event) => setDescription(event.target.value)}
                        disabled={busy}
                        rows={3}
                        className="resize-none text-sm"
                    />
                    <CharCount value={description.length} max={DESCRIPTION_MAX} />
                </div>
                <Button type="submit" size="sm" className="h-8 self-start" disabled={!dirty || !next.title || busy} aria-busy={pending}>
                    <StableLabel labels={[t("access.details.save")]} pending={pending} />
                </Button>
                <AccessError error={error} />
            </form>
        </AccessRow>
    );
}

function CharCount({ value, max }: { value: number; max: number }) {
    return <span className="self-end text-[11px] tabular-nums text-muted-foreground">{value} / {max}</span>;
}
