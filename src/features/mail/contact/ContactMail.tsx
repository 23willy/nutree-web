import { Body, Container, Head, Html, Preview, Section, Text, render } from "@react-email/components";

import type { Mail } from "@/features/mail/mail.server";
import { styles } from "@/features/mail/invite/InviteMail";

type ContactMailInput = {
    to: string;
    from: string;
    message: string;
}

function ContactMail({ from, message }: { from: string; message: string }) {
    return (
        <Html lang="en">
            <Head></Head>
            <Preview>{"Message from " + from}</Preview>
            <Body style={styles.body}>
                <Container style={styles.container}>
                    <Text style={styles.wordmark}>nutree</Text>
                    <Section style={styles.card}>
                        <Text style={styles.title}>{"Message from " + from}</Text>
                        <Text style={{ ...styles.text, whiteSpace: "pre-wrap" }}>{message}</Text>
                    </Section>
                    <Text style={styles.footer}>Sent with the contact form on nutree. Reply to this email to answer the sender.</Text>
                </Container>
            </Body>
        </Html>
    );
}

export async function contactMail({ to, from, message }: ContactMailInput): Promise<Mail> {
    const mail = <ContactMail from={from} message={message}></ContactMail>;

    return {
        to,
        replyTo: from,
        subject: "Contact form: " + from,
        html: await render(mail),
        text: await render(mail, { plainText: true })
    };
}
