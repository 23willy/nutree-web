import {Fragment} from "react";
import {cn} from "@/lib/utils";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import {Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger} from "@/components/ui/select";
import {useMounted} from "@/hooks/useMounted";
import {Skeleton} from "@/components/ui/skeleton";
import {useAPIKeyStore} from "@/features/llm/stores/APIKeyStore";
import {labelOf, ModelLabel, scoreOf, useModelStatsStore} from "@/features/llm/stores/ModelStatsStore";
import {LLMModel} from "@/features/llm/types/providers";
import {APIKeys, connectedProviders, pickModel} from "@/features/chat/actions/sendMessage";

type ModelSelectProps = {
    modelId: string | null;
    onChange: (modelId: string) => void;
};

const LABEL_ORDER: ModelLabel[] = ["recommended", "unlabeled", "notRecommended"];

type ModelPart = {
    label: ModelLabel;
    models: LLMModel[];
};

// splits models by their label and sorts each part by score, best first
function partsOf(models: LLMModel[], scores: Record<string, number>): ModelPart[] {
    const parts: ModelPart[] = [];

    for (const label of LABEL_ORDER) {
        const labeled = models.filter((model) => labelOf(scoreOf(model, scores)) === label);

        if (labeled.length > 0) {
            labeled.sort((a, b) => scoreOf(b, scores) - scoreOf(a, scores));
            parts.push({ label, models: labeled });
        }
    }
    return parts;
}

// returns the first other model in the picker's order, recommended ones first
export function nextModel(modelId: string, apiKeys: APIKeys, scores: Record<string, number>): LLMModel | null {
    for (const provider of connectedProviders(apiKeys)) {
        for (const part of partsOf(provider.models, scores)) {
            const other = part.models.find((model) => model.id !== modelId);

            if (other) {
                return other;
            }
        }
    }
    return null;
}

type ModelRowProps = {
    model: LLMModel;
    index: number;
    score: number;
    selected: boolean;
};

const ROW_SPACE = "pr-5!";
const CHECK_IN_SCORE_SPOT = "[&>span:last-child]:translate-x-3.5";

// every row keeps the same width; the selected row shows the check where the others show their score
function ModelRow({ model, index, score, selected }: ModelRowProps) {
    return (
        <SelectItem index={index} value={model.id} className={cn(ROW_SPACE, selected && CHECK_IN_SCORE_SPOT)}>
            {model.label}
            {!selected && (
                <span className="absolute top-1/2 right-1.5 -translate-y-1/2 tabular-nums text-muted-foreground">{score.toFixed(2)}</span>
            )}
        </SelectItem>
    );
}

export function ModelSelect({ modelId, onChange }: ModelSelectProps) {
    const { t } = useTranslation("chat");
    const mounted = useMounted();
    const apiKeys = useAPIKeyStore((state) => state.apiKeys);
    const scores = useModelStatsStore((state) => state.scores);

    if (!mounted) {
        return <Skeleton className="h-7 w-32 rounded-[10px]" />;
    }

    const choice = pickModel(modelId, apiKeys);
    if (!choice) {
        return null;
    }

    const groups = connectedProviders(apiKeys).map((provider) => ({ provider, parts: partsOf(provider.models, scores) }));
    const allModels = groups.flatMap((group) => group.parts.flatMap((part) => part.models));

    return (
        <Select value={choice.model.id} onValueChange={onChange} size="compact">
            <SelectTrigger className="w-auto" aria-label={t("models.switchModel")} />
            <SelectContent>
                {groups.map((group) => (
                    <SelectGroup key={group.provider.id}>
                        <SelectLabel>{group.provider.label}</SelectLabel>
                        {group.parts.map((part) => (
                            <Fragment key={part.label}>
                                {part.label !== "unlabeled" && <SelectLabel>{t("models." + part.label)}</SelectLabel>}
                                {part.models.map((model) => (
                                    <ModelRow
                                        key={model.id}
                                        model={model}
                                        index={allModels.indexOf(model)}
                                        score={scoreOf(model, scores)}
                                        selected={model.id === choice.model.id}
                                    ></ModelRow>
                                ))}
                            </Fragment>
                        ))}
                    </SelectGroup>
                ))}
            </SelectContent>
        </Select>
    );
}
