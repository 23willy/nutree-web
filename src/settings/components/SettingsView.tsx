"use client";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import {
    Select,
    SelectContent,
    SelectGroup, SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

import {getEffectiveDisplayModeBool, LANGUAGES, useSettingsStore} from "@/settings/stores/SettingsStore";
import {Item, ItemContent, ItemDescription, ItemMedia, ItemTitle} from "@/components/ui/item";

import {
    ChartNoAxesColumn,
    ChartNoAxesColumnIncreasing,
    ArchiveX,
    ArchiveRestore,
    ServerOff,
    Server,
    MoonStar,
    ExternalLink,
    Sun,
    Eye,
    EyeOff,
    Settings,
} from 'lucide-react';

import {getIconElementType} from "@/utils/IconHelper";

import {Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList} from "@/components/ui/command";
import {Separator} from "@/components/ui/separator";
import {InteractiveIcon} from "@/components/InteractiveIcon";
import {useDisplayMode} from "@/settings/hooks/useDisplayMode";
import {useState} from "react";
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle} from "@/components/ui/empty";
import {Input} from "@/components/ui/input";
import {Field, FieldDescription} from "@/components/ui/field";


import {detectProvider} from "@/core/llm/utils/detectProvider";
import {useAPIKey} from "@/core/llm/hooks/useAPIKey";
import {LLMProvider} from "@/core/llm/types/providers";
import {useAPIKeySyncWithPermissions} from "@/core/llm/stores/APIKeyStore";

import {useNotification} from "@/hooks/useNotification";

import {validateApiKey} from "@/core/llm/utils/validateApiKey";

type Language = (typeof LANGUAGES)[number]['value'];

export function SettingsView() {

    const selectedDisplayMode = useSettingsStore((state) => state.selectedDisplayMode);

    const {setDisplayMode} = useDisplayMode();

    const selectedLanguage = useSettingsStore((state) => state.selectedLanguage as Language);
    const setSelectedLanguage = useSettingsStore((state) => state.setSelectedLanguage);

    const allowOptionalCookiesStartIcon = getIconElementType("cookie-off");
    const allowOptionalCookiesEndIcon = getIconElementType("cookie");

    const setSelectedLanguageStartIcon = getIconElementType("globe")
    const setSelectedLanguageEndIcon = getIconElementType("globe-editing");

    const allowAnalyticsStartIcon = ChartNoAxesColumn;
    const allowAnalyticsEndIcon = ChartNoAxesColumnIncreasing;

    const allowLocalStorageStartIcon = ArchiveX;
    const allowLocalStorageEndIcon = ArchiveRestore;

    const allowServerSyncStartIcon = ServerOff;
    const allowServerSyncEndIcon = Server;

    const hideAPIKeyEntryStartIcon = EyeOff;
    const hideAPIKeyEntryEndIcon = Eye;

    const {
        allowOptionalCookies,
        allowAnalytics,
        allowLocalStorage,
        allowServerSync,
        setAllowOptionalCookies,
        setAllowAnalytics,
        setAllowLocalStorage,
        setAllowServerSync,
    } = useSettingsStore();

    const open = useSettingsStore(state => state.isSettingsDialogOpened);
    const { setSettingsDialogOpened, setSettingsDialogClosed } = useSettingsStore();

    const [languageSelectOpen, setLanguageSelectOpen] = useState(false);

    const [newAPIKey, setNewAPIKey] = useState("");
    const [showAPIKey, setShowAPIKey] = useState(false);

    const { setAPIKey, apiKeys} = useAPIKey();

    const apiKeysItems = Object.entries(apiKeys) as [LLMProvider, string][];

    const [validationStates, setValidationStates] = useState<Record<string, "idle" | "loading" | "valid" | "invalid">>({});

    const handleValidate = async (apiKey: string, provider: LLMProvider) => {
        setValidationStates(prev => ({ ...prev, [provider]: "loading" }));
        const result = await validateApiKey(apiKey);

        apiKeyValidationNotification(result);

        setValidationStates(prev => ({ ...prev, [provider]: result ? "valid" : "invalid" }));
    };

    const { requireLocalStorageNotification, settingSavedNotification, errorNotification, apiKeyValidationNotification } = useNotification();

    useAPIKeySyncWithPermissions();

    // TODO: allow user to access all data stored locally. -> visual interface to view and delete stored data (local storage, cookies, indexedDB, etc.) and provided API keys.

    return (
        <div>
            <Dialog open={open} onOpenChange={(v) => v ? setSettingsDialogOpened() : setSettingsDialogClosed()}>
                <DialogTrigger asChild={true}>
                    <Button variant="ghost" size="icon">
                        <Settings size={16} />
                    </Button>
                </DialogTrigger>
                <DialogContent
                    aria-description="Interface for changing settings and preferences for the application"
                    aria-describedby="settings-dialog-description"
                >
                    <DialogHeader>
                        <DialogTitle>
                            Settings
                        </DialogTitle>
                    </DialogHeader>
                    <div className="mb-5">
                        <Command>
                            <CommandInput placeholder="Search...">

                            </CommandInput>
                            <CommandList>
                                <CommandEmpty>

                                </CommandEmpty>
                                <CommandGroup heading="Appearance">
                                    <CommandItem>
                                        <div className="mb-2">
                                            <Item variant="outline">
                                                <ItemMedia variant="icon">
                                                    <InteractiveIcon startIcon={Sun} endIcon={MoonStar} displayedState={getEffectiveDisplayModeBool(selectedDisplayMode)}/>
                                                </ItemMedia>
                                                <ItemContent>
                                                    <ItemTitle>
                                                        Display Mode
                                                    </ItemTitle>
                                                    <ItemDescription className="mb-2">
                                                        Choose how the application should handle light and dark modes.
                                                    </ItemDescription>
                                                    <div>
                                                        <div>
                                                            <RadioGroup
                                                                value={selectedDisplayMode}
                                                                onValueChange={(value) => {
                                                                    if (value === "light" || value === "dark") {
                                                                        try {
                                                                            setDisplayMode(value);
                                                                            console.log("[SettingsDialog] Display mode set to:", value);
                                                                        } catch (error) {
                                                                            console.log("[SettingsDialog] Error setting display mode store:", error);
                                                                        }
                                                                        try {
                                                                            setDisplayMode(value);
                                                                        } catch (error) {
                                                                            console.log("[SettingsDialog] Error toggling to stored display mode:", error);
                                                                        }
                                                                    }
                                                                }}
                                                                className="flex flex-col space-y-1 pt-px" // pt-px to align baseline better if needed
                                                            >
                                                                <div className="flex items-center space-x-2">
                                                                    <RadioGroupItem value="light" id="displaymode_light" />
                                                                    <Label htmlFor="displaymode_light" className="font-normal cursor-pointer">Light</Label>
                                                                </div>
                                                                <div className="flex items-center space-x-2">
                                                                    <RadioGroupItem value="dark" id="displaymode_dark" />
                                                                    <Label htmlFor="displaymode_dark" className="font-normal cursor-pointer">Dark</Label>
                                                                </div>
                                                            </RadioGroup>
                                                        </div>
                                                    </div>
                                                </ItemContent>
                                            </Item>
                                        </div>
                                    </CommandItem>
                                    <CommandItem>
                                        <div className="mt-3">
                                            <Item variant="outline">
                                                <ItemMedia variant="icon">
                                                    <InteractiveIcon easing="smooth" startIcon={setSelectedLanguageStartIcon} endIcon={setSelectedLanguageEndIcon} displayedState={languageSelectOpen}></InteractiveIcon>
                                                </ItemMedia>
                                                <ItemContent>
                                                    <ItemTitle>
                                                        Language
                                                    </ItemTitle>
                                                    <ItemDescription className="mb-2">
                                                        Select your preferred language for the application interface.
                                                    </ItemDescription>
                                                    <div>
                                                        <Select value={selectedLanguage} onOpenChange={setLanguageSelectOpen} open={languageSelectOpen} onValueChange={setSelectedLanguage as (value: string) => void}>
                                                            <SelectTrigger>
                                                                <SelectValue>
                                                                    {LANGUAGES.find((l) => l.value === selectedLanguage)?.label || "Select Language"}
                                                                </SelectValue>
                                                            </SelectTrigger>
                                                            <SelectContent position="popper">
                                                                <SelectGroup>
                                                                    <SelectLabel>Languages</SelectLabel>
                                                                    {LANGUAGES.map((option) => (
                                                                        <SelectItem key={option.value} value={option.value}>
                                                                            {option.label}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectGroup>
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                </ItemContent>
                                            </Item>
                                        </div>
                                    </CommandItem>
                                </CommandGroup>
                                <CommandGroup heading="Privacy">
                                    <div>
                                        <CommandItem
                                            onSelect={() => setAllowOptionalCookies(!allowOptionalCookies)}
                                            className=""
                                            aria-checked={allowOptionalCookies}
                                        >
                                            <Item variant={allowOptionalCookies ? "selected" : "outline"}>
                                                <ItemMedia variant={allowOptionalCookies ? "selected" : "icon"}>
                                                    <InteractiveIcon easing="smooth" startIcon={allowOptionalCookiesStartIcon} endIcon={allowOptionalCookiesEndIcon} displayedState={allowOptionalCookies}></InteractiveIcon>                                                </ItemMedia>
                                                <ItemContent>
                                                    <ItemTitle>
                                                        Optional Cookies
                                                    </ItemTitle>
                                                    <ItemDescription className="text-sm">
                                                        Opt in to all optional cookies. Every collection or disclosure of data follows strict guidelines and is only done if necessary for functionality or for academic research. Your data is anonymized.
                                                    </ItemDescription>
                                                    <div className="mt-2">
                                                        <Separator className="mb-1" />
                                                        <p className="text-[0.7rem] leading-tight text-muted-foreground/75">
                                                            <ExternalLink
                                                                size={10}
                                                                strokeWidth={1.5}
                                                                className="float-left mr-2 mt-0.5 shrink-0"
                                                            />
                                                            We will never share your data if not necessary for functionality or for academic research. To learn more, read our {" "}
                                                            <a href="/privacy" className="underline">Privacy Policy</a>.
                                                        </p>
                                                        <div className="clear-both" />
                                                    </div>
                                                </ItemContent>
                                            </Item>
                                        </CommandItem>
                                        <CommandItem
                                            onSelect={() => setAllowAnalytics(!allowAnalytics)}
                                            className=""
                                            aria-checked={allowAnalytics}
                                        >
                                            <Item variant={allowAnalytics ? "selected" : "outline"}>
                                                <ItemMedia variant={allowAnalytics ? "selected" : "icon"}>
                                                    <InteractiveIcon easing="smooth" startIcon={allowAnalyticsStartIcon} endIcon={allowAnalyticsEndIcon} displayedState={allowAnalytics}></InteractiveIcon>                                                </ItemMedia>
                                                <ItemContent>
                                                    <ItemTitle>
                                                        Analytics
                                                    </ItemTitle>
                                                    <ItemDescription className="text-sm">
                                                        Allow us to use analytics to enable us to research and improve your experience. Your data is anonymized.
                                                    </ItemDescription>
                                                    <div className="mt-2">
                                                        <Separator className="mb-1" />
                                                        <p className="text-[0.7rem] leading-tight text-muted-foreground/75">
                                                            <ExternalLink
                                                                size={10}
                                                                strokeWidth={1.5}
                                                                className="float-left mr-2 mt-0.5 shrink-0"
                                                            />
                                                            To learn more about how we treat your privacy and how analytics enable us, please visit our{" "}
                                                            <a href="/privacy#analytics" className="underline">Privacy Policy</a>.
                                                        </p>
                                                        <div className="clear-both" />
                                                    </div>
                                                </ItemContent>
                                            </Item>
                                        </CommandItem>

                                        <CommandItem
                                            onSelect={() => setAllowLocalStorage(!allowLocalStorage)}
                                            className=""
                                            aria-checked={allowLocalStorage}
                                        >
                                            <Item variant={allowLocalStorage ? "selected" : "outline"}>
                                                <ItemMedia variant={allowLocalStorage ? "selected" : "icon"}>
                                                    <InteractiveIcon easing="clean" startIcon={allowLocalStorageStartIcon} endIcon={allowLocalStorageEndIcon} displayedState={allowLocalStorage}></InteractiveIcon>                                                </ItemMedia>
                                                <ItemContent>
                                                    <ItemTitle>
                                                        Local storage
                                                    </ItemTitle>
                                                    <ItemDescription className="text-sm">
                                                        Allow us to use your browsers local storage to maintain states beyond sessions and allow customization.
                                                    </ItemDescription>
                                                    <div className="mt-2">
                                                        <Separator className="mb-1" />
                                                        <p className="text-[0.7rem] leading-tight text-muted-foreground/75">
                                                            <ExternalLink
                                                                size={10}
                                                                strokeWidth={1.5}
                                                                className="float-left mr-2 mt-0.5 shrink-0"
                                                            />
                                                            To learn more about what is stored and about our view on how we handle your data or do not even collect it in the first place, please visit our {" "}
                                                            <a href="/privacy" className="underline">Privacy Policy</a>.
                                                        </p>
                                                        <div className="clear-both" />
                                                    </div>
                                                </ItemContent>
                                            </Item>
                                        </CommandItem>
                                        <CommandItem
                                            onSelect={() => !allowLocalStorage ? undefined : setAllowServerSync(!allowServerSync)}
                                            className=""
                                            aria-checked={allowServerSync}
                                            aria-disabled={!allowLocalStorage}
                                        >
                                            <Item variant={allowServerSync ? "selected" : "outline"}>
                                                <ItemMedia variant={allowServerSync ? "selected" : "icon"}>
                                                    <InteractiveIcon easing="clean" startIcon={allowServerSyncStartIcon} endIcon={allowServerSyncEndIcon} displayedState={allowServerSync}></InteractiveIcon>
                                                </ItemMedia>
                                                <ItemContent>
                                                    <ItemTitle>
                                                        Server sync
                                                    </ItemTitle>
                                                    <ItemDescription className="text-sm">
                                                        {!allowLocalStorage
                                                            ? "Enable local storage first to allow server sync."
                                                            : "Your data is stored on our own servers in Frankfurt, Germany. Our infrastructure is hosted in an ISAE, ISO and TÜV certified datacenter, powered by 100% renewable energy, under German and European law and only under our control."
                                                        }
                                                    </ItemDescription>
                                                    <div className="mt-2">
                                                        <Separator className="mb-1" />
                                                        <p className="text-[0.7rem] leading-tight text-muted-foreground/75">
                                                            <ExternalLink
                                                                size={10}
                                                                strokeWidth={1.5}
                                                                className="float-left mr-2 mt-0.5 shrink-0"
                                                            />
                                                            Your data is stored exclusively on infrastructure we control. It is never shared with third parties. See our{" "}
                                                            <a href="/privacy" className="underline">Privacy Policy</a>.
                                                        </p>
                                                        <div className="clear-both" />
                                                    </div>
                                                </ItemContent>
                                            </Item>
                                        </CommandItem>
                                    </div>
                                </CommandGroup>
                                <CommandGroup heading="API Keys">
                                    {apiKeysItems.length > 0 && (
                                        <CommandItem>
                                            <div className="flex gap-2">
                                                {apiKeysItems.map(([provider, apiKey]) => (
                                                    <Item key={provider} variant="outline">
                                                        <ItemContent>
                                                            <ItemTitle>
                                                                {provider}
                                                            </ItemTitle>
                                                            <ItemDescription>
                                                                {apiKey.slice(0,8)}••••••••
                                                            </ItemDescription>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="mt-2 w-full"
                                                                disabled={validationStates[provider] === "loading"}
                                                                onClick={() => handleValidate(apiKey, provider)}
                                                            >
                                                                {validationStates[provider] === "loading" && "Validating..."}
                                                                {validationStates[provider] === "valid" && "✓ Valid"}
                                                                {validationStates[provider] === "invalid" && "✗ Invalid"}
                                                                {(!validationStates[provider] || validationStates[provider] === "idle") && "Validate"}
                                                            </Button>
                                                        </ItemContent>
                                                    </Item>
                                                ))}
                                            </div>
                                        </CommandItem>
                                    )}

                                    {apiKeysItems.length === 0 && (
                                        <CommandItem>
                                            <Empty>
                                                <EmptyHeader>
                                                    <EmptyMedia>

                                                    </EmptyMedia>
                                                    <EmptyTitle>
                                                        No API Keys provided...
                                                    </EmptyTitle>
                                                    <EmptyDescription>
                                                        To learn more about why you would need a API Key how to add one, please click {" "}
                                                        <a href="/blog/api-key" className="underline">here</a>.
                                                    </EmptyDescription>
                                                </EmptyHeader>
                                                <EmptyContent>
                                                    <Field>
                                                        <div className="flex flex-col gap-2 w-full">
                                                            <div className="flex gap-2">
                                                                <Input
                                                                    id="add-new-api-key"
                                                                    placeholder="Enter your key here..."
                                                                    className="flex-1"
                                                                    type={showAPIKey ? "text" : "password"}
                                                                    value={newAPIKey}
                                                                    onChange={(e) => setNewAPIKey(e.target.value)}
                                                                />
                                                                <Button
                                                                    variant="outline"
                                                                    size="icon"
                                                                    aria-label="Show Input"
                                                                    onClick={() => setShowAPIKey(!showAPIKey)}>
                                                                    <InteractiveIcon
                                                                        easing="elastic"
                                                                        startIcon={hideAPIKeyEntryStartIcon}
                                                                        endIcon={hideAPIKeyEntryEndIcon}
                                                                        displayedState={showAPIKey}
                                                                    />
                                                                </Button>
                                                            </div>
                                                            <Button
                                                                className="w-full"
                                                                disabled={newAPIKey.length < 7 || detectProvider(newAPIKey) === null}
                                                                onClick={() => {
                                                                    if(!requireLocalStorageNotification()) return;

                                                                    const provider = detectProvider(newAPIKey) as LLMProvider;
                                                                    if(provider !== null) {
                                                                        const saved = setAPIKey(provider, newAPIKey);

                                                                        if(saved) {
                                                                            settingSavedNotification("Saved successfully.")
                                                                        } else {
                                                                            errorNotification("failed", "pelase asdasd");
                                                                        }
                                                                        setNewAPIKey("");
                                                                    }
                                                                }
                                                            }
                                                            >
                                                                Add</Button>
                                                        </div>
                                                        <FieldDescription>
                                                            {newAPIKey.length > 6
                                                                ? detectProvider(newAPIKey) !== null
                                                                    ? <>Detected provider: <strong>{detectProvider(newAPIKey)}</strong></>
                                                                    : "Unkown Provider - key not recognized"
                                                                : newAPIKey.length > 0
                                                                    ? "Unkown Provider - keep typing"
                                                                    : "Currently we support API-Keys from Google Gemini, Anthropic and OpenAI."

                                                            }
                                                        </FieldDescription>
                                                    </Field>
                                                </EmptyContent>
                                            </Empty>
                                        </CommandItem>
                                    )}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}
