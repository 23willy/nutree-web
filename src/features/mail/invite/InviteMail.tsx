import type { CSSProperties } from "react";
import { Body, Button, Container, Head, Html, Link, Preview, Section, Text, render } from "@react-email/components";

import { interpolate, LOCALE_META, type Locale } from "@/locales/registry";
import { inviteTexts } from "./texts";

const colors = {
    background: "#FCFAF5",
    foreground: "#14110E",
    card: "#FFFDF9",
    mutedForeground: "#6D6861",
    border: "#E4E1DA",
    green600: "#2D6A4F"
}

export const styles = {
    body: { backgroundColor: colors.background, color: colors.foreground, fontFamily: "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif", margin: "0" },
    container: { maxWidth: "480px", padding: "32px 16px" },
    wordmark: { color: colors.green600, fontSize: "20px", fontWeight: "700", margin: "0 0 16px" },
    card: { backgroundColor: colors.card, border: "1px solid " + colors.border, borderRadius: "12px", padding: "28px" },
    title: { fontSize: "20px", fontWeight: "600", lineHeight: "28px", margin: "0 0 8px" },
    text: { fontSize: "15px", lineHeight: "24px", margin: "0 0 24px" },
    button: { backgroundColor: colors.green600, borderRadius: "999px", color: colors.card, fontSize: "15px", fontWeight: "600", padding: "12px 24px" },
    copyLink: { color: colors.mutedForeground, fontSize: "13px", lineHeight: "20px", margin: "24px 0 4px" },
    link: { color: colors.green600, fontSize: "13px", lineHeight: "20px", wordBreak: "break-all" },
    footer: { color: colors.mutedForeground, fontSize: "12px", lineHeight: "18px", margin: "16px 0 0" }
} satisfies Record<string, CSSProperties>;

export type InviteMailProps = {
    locale: Locale;
    inviter: string;
    role: string;
    boardTitle: string;
    link: string;
}

function InviteMail({ locale, inviter, role, boardTitle, link }: InviteMailProps) {
    const texts = inviteTexts[locale];
    const fill = (template: string) => interpolate(template, { inviter, role });

    return (
        <Html lang={LOCALE_META[locale].tag}>
            <Head />
            <Preview>{fill(texts.intro)}</Preview>
            <Body style={styles.body}>
                <Container style={styles.container}>
                    <Text style={styles.wordmark}>nutree</Text>
                    <Section style={styles.card}>
                        <Text style={styles.title}>{boardTitle}</Text>
                        <Text style={styles.text}>{fill(texts.intro)}</Text>
                        <Button href={link} style={styles.button}>{texts.button}</Button>
                        <Text style={styles.copyLink}>{texts.copyLink}</Text>
                        <Link href={link} style={styles.link}>{link}</Link>
                    </Section>
                    <Text style={styles.footer}>{fill(texts.footer)} {texts.validity} {texts.ignore}</Text>
                    <Text style={styles.footer}>
                        <Link href={new URL("/privacy", link).toString()} style={styles.link}>{texts.privacy}</Link>
                    </Text>
                </Container>
            </Body>
        </Html>
    );
}

export async function renderInviteMail(props: InviteMailProps): Promise<{ subject: string; html: string; text: string }> {
    const mail = <InviteMail {...props} />;
    const subject = interpolate(inviteTexts[props.locale].subject, { inviter: props.inviter });

    return {
        subject,
        html: await render(mail),
        text: await render(mail, { plainText: true })
    };
}
