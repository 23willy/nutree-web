import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Footer } from "@/components/nav/Footer";
import { Header } from "@/components/nav/Header";
import { AUTH_COOKIE, AUTH_COOKIE_OPTIONS, createSessionAccount } from "@/features/auth/appwrite.server";
import { LEGAL_COOKIE, LEGAL_VERSION, PRIVACY_VERSION, TERMS_VERSION, safeNext } from "@/features/auth/auth.constants";
import { LegalUpdateView } from "@/features/auth/views/LegalUpdateView";

type Props = {
    searchParams: Promise<{ next?: string | string[] }>;
};

async function acceptLegal(formData: FormData) {
    "use server";
    const cookieStore = await cookies();
    const secret = cookieStore.get(AUTH_COOKIE)?.value;

    if (!secret) {
        redirect("/login");
    }

    try {
        await createSessionAccount(secret).updatePrefs({ legalVersion: LEGAL_VERSION, legalAcceptedAt: new Date().toISOString() });
    } catch {
        cookieStore.delete(AUTH_COOKIE);
        redirect("/login");
    }
    cookieStore.set(LEGAL_COOKIE, LEGAL_VERSION, AUTH_COOKIE_OPTIONS);
    redirect(safeNext(String(formData.get("next"))) ?? "/dashboard");
}

export default async function Page({ searchParams }: Props) {
    const { next } = await searchParams;
    const [terms, privacy] = ((await cookies()).get(LEGAL_COOKIE)?.value ?? "").split(".");

    return (
        <div>
            <Header></Header>
            <LegalUpdateView
                next={typeof next === "string" ? next : ""}
                termsChanged={terms !== TERMS_VERSION}
                privacyChanged={privacy !== PRIVACY_VERSION}
                acceptLegal={acceptLegal}
            ></LegalUpdateView>
            <Footer></Footer>
        </div>
    );
}
