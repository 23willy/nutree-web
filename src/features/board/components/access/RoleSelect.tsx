import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { AssignableRole } from "@/features/board/types";
import { roleSchema } from "@/features/board/board.schemas";

import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";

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
            size="compact"
            onValueChange={(next) => {
                const parsed = roleSchema.safeParse(next);
                if (parsed.success) {
                    onChange(parsed.data);
                }
            }}
        >
            <SelectTrigger className="h-8 w-auto min-w-32 shrink-0" aria-label={label} />
            <SelectContent>
                {ROLE_OPTIONS.map((option, index) => (
                    <SelectItem key={option} index={index} value={option}>
                        {t(`access.roles.${option}`)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
