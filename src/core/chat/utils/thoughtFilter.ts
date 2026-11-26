import { Locale, LOCALES, messagesFor } from "@/locales/registry";

const MIN_LANGUAGE_HITS = 2;
const MAX_CHECKED_SENTENCES = 10;

const THOUGHT_WORDS = LOCALES.map((locale) => ({ locale, ...messagesFor(locale, "chat").chat.thoughtWords }));

function wordsOf(sentence: string): string[] {
    return sentence.toLowerCase().split(/[^\p{L}]+/u).filter((word) => word !== "");
}

// returns the language with the most common-word hits, or null on a tie or too few hits
function languageOf(words: string[]): Locale | null {
    let best: Locale | null = null;
    let bestHits = 0;
    let tied = false;

    for (const list of THOUGHT_WORDS) {
        const hits = words.filter((word) => list.common.includes(word)).length;

        if (hits > bestHits) {
            best = list.locale;
            bestHits = hits;
            tied = false;
        } else if (hits === bestHits) {
            tied = true;
        }
    }

    if (tied || bestHits < MIN_LANGUAGE_HITS) {
        return null;
    }
    return best;
}

function hasBlockedWord(words: string[], locale: Locale): boolean {
    const text = " " + words.join(" ");
    const blocked = messagesFor(locale, "chat").chat.thoughtWords.blocked;

    return blocked.some((word) => text.includes(" " + word));
}

function isShowableThought(sentence: string, locale: Locale): boolean {
    const words = wordsOf(sentence);

    if (words.length < 3) {
        return false;
    }
    if (/[{}\[\]":]/.test(sentence)) {
        return false;
    }
    if (/^[-\d]/.test(sentence)) {
        return false;
    }
    if (languageOf(words) !== locale) {
        return false;
    }
    return !hasBlockedWord(words, locale);
}

// returns the newest filtered and finished sentence of the model's thinking
export function currentThought(text: string, locale: Locale): string {
    const sentences = text.split(/[.!?\n]/);
    sentences.pop();

    const oldest = Math.max(0, sentences.length - MAX_CHECKED_SENTENCES);

    for (let i = sentences.length - 1; i >= oldest; i--) {
        const sentence = sentences[i].trim();
        if (isShowableThought(sentence, locale)) {
            return sentence;
        }
    }
    return "";
}
