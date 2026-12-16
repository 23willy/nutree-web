import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { useMounted } from "@/hooks/useMounted";

function partOfDay(hour: number): "morning" | "afternoon" | "evening" {
    if (hour >= 5 && hour < 12) {
        return "morning";
    }
    if (hour >= 12 && hour < 18) {
        return "afternoon";
    }
    return "evening";
}

export function useGreeting(name: string): string | null {
    const { t } = useTranslation("common");
    const mounted = useMounted();

    if (!mounted) {
        return null;
    }

    const greeting = t("greeting." + partOfDay(new Date().getHours()));
    const firstName = name.trim().split(/\s+/)[0];
    if (!firstName) {
        return greeting;
    }
    return t("greeting.named", { greeting, name: firstName });
}
