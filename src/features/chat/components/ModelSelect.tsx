import {Fragment} from "react";
import {ChevronDown} from "lucide-react";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import {DropdownLabel} from "@/components/ui/dropdown";
import {MenuItem} from "@/components/ui/menu-item";
import {Button} from "@/components/ui/fluid-button";
import {BarMenu, ROW_NOTE} from "@/features/chat/components/CommandMenu";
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
    onPick: (modelId: string) => void;
};

// the selected row shows the check where the others show their score
function ModelRow({ model, index, score, selected, onPick }: ModelRowProps) {
    return (
        <MenuItem
            index={index}
            label={model.label}
            checked={selected}
            onSelect={() => onPick(model.id)}
            data-note={selected ? undefined : score.toFixed(2)}
            className={ROW_NOTE}
        ></MenuItem>
    );
}

export function ModelSelect({ modelId, onChange }: ModelSelectProps) {
    const { t } = useTranslation("chat");
    const apiKeys = useAPIKeyStore((state) => state.apiKeys);
    const scores = useModelStatsStore((state) => state.scores);

    const choice = pickModel(modelId, apiKeys);
    if (!choice) {
        return null;
    }

    const groups = connectedProviders(apiKeys).map((provider) => ({ provider, parts: partsOf(provider.models, scores) }));
    const allModels = groups.flatMap((group) => group.parts.flatMap((part) => part.models));

    const chip = (
        <Button variant="tertiary" size="compact" trailingIcon={ChevronDown} aria-label={t("models.switchModel")}>
            {choice.model.label}
        </Button>
    );

    return (
        <BarMenu chip={chip} checkedIndex={allModels.findIndex((model) => model.id === choice.model.id)}>
            {groups.map((group) => (
                <Fragment key={group.provider.id}>
                    <DropdownLabel>{group.provider.label}</DropdownLabel>
                    {group.parts.map((part) => (
                        <Fragment key={part.label}>
                            {part.label !== "unlabeled" && <DropdownLabel>{t("models." + part.label)}</DropdownLabel>}
                            {part.models.map((model) => (
                                <ModelRow
                                    key={model.id}
                                    model={model}
                                    index={allModels.indexOf(model)}
                                    score={scoreOf(model, scores)}
                                    selected={model.id === choice.model.id}
                                    onPick={onChange}
                                ></ModelRow>
                            ))}
                        </Fragment>
                    ))}
                </Fragment>
            ))}
        </BarMenu>
    );
}
