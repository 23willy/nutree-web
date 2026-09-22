import { useTranslation } from "@/core/settings/hooks/useTranslation";

import { AssignableRole } from "@/board/hooks/useMembers";
import { roleSchema } from "@/board/board.schemas";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ROLE_OPTIONS: AssignableRole[] = ["editor", "viewer"];

type Props = {
    value: AssignableRole;
    onChange: (role: AssignableRole) => void;
    disabled: boolean;
    label: string;
};

export function RoleSelect({ value, onChange, disabled, label }: Props) {
    const { t } = useTranslation("boards");

    return (
        <Select
            value={value}
            disabled={disabled}
            onValueChange={(next) => {
                const parsed = roleSchema.safeParse(next);
                if (parsed.success) {
                    onChange(parsed.data);
                }
            }}
        >
            <SelectTrigger size="sm" className="w-auto min-w-32 shrink-0" aria-label={label}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" align="start" avoidCollisions={false}>
                {ROLE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                        {t(`access.roles.${option}`)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
