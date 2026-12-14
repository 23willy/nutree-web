import type { Locale } from "@/locales/registry";

type InviteTexts = {
    subject: string;
    intro: string;
    button: string;
    copyLink: string;
    footer: string;
    validity: string;
    ignore: string;
    privacy: string;
}

// the invite mail's text per language; {inviter} and {role} are filled in when the mail is rendered.
export const inviteTexts = {
    English: {
        subject: "{inviter} invited you to a board on nutree",
        intro: "{inviter} invited you to a board on nutree as {role}.",
        button: "Open invitation",
        copyLink: "Or copy this link into your browser:",
        footer: "You're receiving this email because {inviter} invited you to a board on nutree.",
        validity: "The invitation is valid for 30 days.",
        ignore: "If you didn't expect this invitation, you can ignore this email.",
        privacy: "How nutree handles your email address: Privacy Policy"
    },
    German: {
        subject: "{inviter} hat dich zu einem Board auf nutree eingeladen",
        intro: "{inviter} hat dich als {role} zu einem Board auf nutree eingeladen.",
        button: "Einladung öffnen",
        copyLink: "Oder kopiere diesen Link in deinen Browser:",
        footer: "Du erhältst diese E-Mail, weil {inviter} dich zu einem Board auf nutree eingeladen hat.",
        validity: "Die Einladung ist 30 Tage gültig.",
        ignore: "Falls du diese Einladung nicht erwartet hast, kannst du diese E-Mail ignorieren.",
        privacy: "Wie nutree mit deiner E-Mail-Adresse umgeht: Datenschutzerklärung"
    }
} satisfies Record<Locale, InviteTexts>;
