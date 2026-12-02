import { UserProfile } from "@/features/user/stores/UserStore";
import english from "@/locales/english/onboarding.json";
import {Locale} from "@/locales/registry";

const { step2Body, step3Goals, step4City } = english.onboarding;
const { levels } = step3Goals.foodPreferences;

const REPLY_RULES = [
    "Write your answer in the text field as markdown. Separate every paragraph and every list item with a line break (\\n) and leave an empty line before a list.",
    "Whenever your answer contains a recipe (ingredients and steps), always fill the recipe field too: amounts always as numbers with one of the allowed units, also for salt, pepper and spices (\"2 g salt\"), and \"piece\" for things you count, like eggs, ingredient names as plain base ingredients in the reply language (\"tomato\", not \"2 ripe tomatoes\"). Write the cooking steps in the text as usual and also put them into steps, one step per item without numbering. Fill minutes with the total time and nutrition with your estimate per serving. The allowed units are only for the recipe field: in the text, write amounts the natural way in the reply language (\"1 onion\", not \"1 piece onion\").",
    "When the user asks what to cook, fill suggestions with up to 3 dishes, why each fits, and the ingredients that are missing."
];

function line(label: string, value: string | number | null): string | null {
    if (value === null || value === "") {
        return null;
    }
    return label + ": " + value;
}

function list(label: string, values: string[]): string | null {
    if (values.length === 0) {
        return null;
    }
    return label + ": " + values.join(", ");
}

function inEuros(amount: number | null): string | null {
    if (amount === null) {
        return null;
    }
    return amount + " €";
}

function profileLines(profile: UserProfile): string[] {
    const lines = [
        line(step2Body.weightGoal.label, profile.selectedWeightGoal && step2Body.weightGoal.options[profile.selectedWeightGoal]),
        line(step3Goals.diet.label, profile.diet && step3Goals.diet.options[profile.diet]),
        list(levels.never, profile.foodPreferences.never),
        list(levels.ratherNot, profile.foodPreferences.ratherNot),
        list(levels.love, profile.foodPreferences.love),
        list(step3Goals.nutritionGoals.label, profile.nutritionGoals.map((goal) => step3Goals.nutritionGoals.options[goal])),
        line(step4City.servings.title, profile.servings),
        line(step4City.weeklyBudget.label, inEuros(profile.weeklyBudget))
    ];

    return lines.filter((value): value is string => value !== null);
}

function sessionLines(locale: Locale): string[] {
    return [
        "Reply in " + locale + ". Also write the recipe field in " + locale + ": ingredient names and steps.",
        "Today is " + new Date().toDateString() + "."
    ];
}

function nameLines(profile: UserProfile): string[] {
    if (!profile.name) {
        return [];
    }
    return ["When you address the user by name, write {name} instead of a name."];
}

export function buildSystemPrompt(profile: UserProfile, locale: Locale, withProfile: boolean): string {
    const rules = [...REPLY_RULES, ...sessionLines(locale), ...nameLines(profile)];

    if (!withProfile) {
        return rules.join("\n");
    }

    const lines = profileLines(profile);

    if (lines.length === 0) {
        return rules.join("\n");
    }
    return [...rules, "", "About the user:", ...lines].join("\n");
}
