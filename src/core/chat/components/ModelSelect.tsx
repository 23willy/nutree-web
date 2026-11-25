import {useTranslation} from "@/core/settings/hooks/useTranslation";
import {Select, SelectContent, SelectItem, SelectTrigger} from "@/components/ui/select";
import {GEMINI_MODELS} from "@/core/llm/providers/gemini";
import {useMounted} from "@/hooks/useMounted";
import {Skeleton} from "@/components/ui/skeleton";

type ModelSelectProps = {
    value: string;
    onChange: (modelId: string) => void;
};

// TODO: smart selection nto just gemini lol

export function ModelSelect({ value, onChange }: ModelSelectProps) {
    const { t } = useTranslation("chat");
    const mounted = useMounted();

    if (!mounted) {
        return <Skeleton className="h-7 w-32 rounded-[10px]" />;
    }

    return (
        <Select value={value} onValueChange={onChange} size="compact">
            <SelectTrigger className="w-auto" aria-label={t("models.switchModel")} />
            <SelectContent>
                {GEMINI_MODELS.map((model, index) => (
                    <SelectItem key={model.id} index={index} value={model.id}>
                        {model.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}