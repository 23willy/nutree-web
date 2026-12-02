"use client";

import {
    ArchiveRestore,
    ArchiveX,
    ChartNoAxesColumn,
    ChartNoAxesColumnIncreasing,
    UserRoundCheck,
    UserRoundX,
} from "lucide-react";

import { CommandGroup } from "@/components/ui/command";
import { getIconElementType } from "@/components/Icon";
import { InteractiveIcon } from "@/components/InteractiveIcon";
import { SettingsToggleRow } from "@/features/settings/components/SettingsRow";
import { settingsSearchTerm } from "@/features/settings/utils/settingsSearch";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { useSettingsStore } from "@/features/settings/stores/SettingsStore";

const optionalCookiesStartIcon = getIconElementType("cookie-off");
const optionalCookiesEndIcon = getIconElementType("cookie");

const serverSyncStartIcon = getIconElementType("server-off");
const serverSyncEndIcon = getIconElementType("server");

export function SettingsPrivacyGroup() {
    const {
        allowOptionalCookies,
        allowAnalytics,
        allowLocalStorage,
        allowServerSync,
        allowPersonalizedAnswers,
        setAllowOptionalCookies,
        setAllowAnalytics,
        setAllowLocalStorage,
        setAllowServerSync,
        setAllowPersonalizedAnswers,
    } = useSettingsStore();

    const { translations } = useTranslation("settings");
    const t = translations.privacy;

    return (
        <CommandGroup heading={t?.title}>
            <SettingsToggleRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("privacy.optionalCookies")}
                icon={
                    <InteractiveIcon
                        easing="smooth"
                        startIcon={optionalCookiesStartIcon}
                        endIcon={optionalCookiesEndIcon}
                        displayedState={allowOptionalCookies}
                    />
                }
                label={t?.optionalCookies?.title ?? ""}
                description={t?.optionalCookies?.description}
                learnMoreLabel={t?.learnMore}
                active={allowOptionalCookies}
                onSelect={() => setAllowOptionalCookies(!allowOptionalCookies)}
                privacyHref="/faq?category=privacy&open=are-cookies-used"
            />

            <SettingsToggleRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("privacy.analytics")}
                icon={
                    <InteractiveIcon
                        easing="smooth"
                        startIcon={ChartNoAxesColumn}
                        endIcon={ChartNoAxesColumnIncreasing}
                        displayedState={allowAnalytics}
                    />
                }
                label={t?.analytics?.title ?? ""}
                description={t?.analytics?.description}
                learnMoreLabel={t?.learnMore}
                active={allowAnalytics}
                onSelect={() => setAllowAnalytics(!allowAnalytics)}
            />

            <SettingsToggleRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("privacy.localStorage")}
                icon={
                    <InteractiveIcon
                        easing="clean"
                        startIcon={ArchiveX}
                        endIcon={ArchiveRestore}
                        displayedState={allowLocalStorage}
                    />
                }
                label={t?.localStorage?.title ?? ""}
                description={t?.localStorage?.description}
                learnMoreLabel={t?.learnMore}
                active={allowLocalStorage}
                onSelect={() => setAllowLocalStorage(!allowLocalStorage)}
                privacyHref="/faq?category=privacy&open=what-data-is-stored"
            />

            <SettingsToggleRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("privacy.serverSync")}
                icon={
                    <InteractiveIcon
                        easing="clean"
                        startIcon={serverSyncStartIcon}
                        endIcon={serverSyncEndIcon}
                        displayedState={allowServerSync}
                    />
                }
                label={t?.serverSync?.title ?? ""}
                description={
                    allowLocalStorage
                        ? t?.serverSync?.description
                        : t?.serverSync?.descriptionStorageOff
                }
                learnMoreLabel={t?.learnMore}
                active={allowServerSync}
                disabled={!allowLocalStorage}
                disabledHint={t?.serverSync?.disabledHint}
                onSelect={() => setAllowServerSync(!allowServerSync)}
                privacyHref="/faq?category=privacy&open=where-is-data-stored"
            />

            <SettingsToggleRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("privacy.personalizedAnswers")}
                icon={
                    <InteractiveIcon
                        easing="clean"
                        startIcon={UserRoundX}
                        endIcon={UserRoundCheck}
                        displayedState={allowPersonalizedAnswers}
                    ></InteractiveIcon>
                }
                label={t?.personalizedAnswers?.title ?? ""}
                description={t?.personalizedAnswers?.description}
                learnMoreLabel={t?.learnMore}
                active={allowPersonalizedAnswers}
                onSelect={() => setAllowPersonalizedAnswers(!allowPersonalizedAnswers)}
            ></SettingsToggleRow>
        </CommandGroup>
    );
}