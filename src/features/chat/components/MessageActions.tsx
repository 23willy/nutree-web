import {Tooltip} from "@/components/ui/tooltip";
import {Button} from "@/components/ui/fluid-button";
import { IconSwap } from "@/components/IconSwap";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import {ReactNode, useEffect, useState} from "react";
import {Check, Copy, Pencil, RotateCcw} from "lucide-react";

const COPY_ICONS = { idle: Copy, done: Check };
const COPIED_MS = 1500;

type ActionButtonProps = {
    onClick: () => void;
    children: ReactNode;
    label: string;
};

function ActionButton({ onClick, children, label }: ActionButtonProps) {
    return (
        <Tooltip content={label}>
            <Button variant="ghost" size="icon-compact" aria-label={label} onClick={onClick}>
                {children}
            </Button>
        </Tooltip>
    )
}

export function CopyAction({ text, onCopy }: { text: string; onCopy?: () => void }) {
    const { t } = useTranslation("chat");
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) {
            return;
        }
        const timer = setTimeout(() => setCopied(false), COPIED_MS);
        return () => clearTimeout(timer);
    }, [copied]);

    async function copy() {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            onCopy?.();
        } catch {
            setCopied(false);
        }
    }

    return (
        <ActionButton label={copied ? t("actions.copied") : t("actions.copy")} onClick={copy}>
            <IconSwap icons={COPY_ICONS} value={copied ? "done" : "idle"} size={14} />
        </ActionButton>
    )
}

export function EditAction({ onEdit }: { onEdit: () => void }) {
    const { t } = useTranslation("chat");

    return (
        <ActionButton label={t("actions.edit")} onClick={onEdit}>
            <Pencil />
        </ActionButton>
    );
}

export function RetryAction({ onRetry }: { onRetry: () => void }) {
    const { t } = useTranslation("chat");

    return (
        <ActionButton label={t("actions.retry")} onClick={onRetry}>
            <RotateCcw />
        </ActionButton>
    );
}


