import { boardIdSchema } from "@/board/board.schemas";
import { findOwnInvite, toReceivedInvites } from "@/board/invites.server";
import { ReceivedInvite } from "@/board/types";
import { InviteView } from "@/board/views/InviteView";
import { Footer } from "@/components/nav/Footer";
import { Header } from "@/components/nav/header";
import { getSessionUser } from "@/core/auth/session.server";

type Props = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ token?: string | string[] }>;
};

async function loadInvite(id: string, token: string | undefined, email: string | undefined): Promise<ReceivedInvite | null> {
    if (!boardIdSchema.safeParse(id).success) {
        return null;
    }

    const invite = await findOwnInvite(id, token, email);

    if (!invite) {
        return null;
    }

    const [received] = await toReceivedInvites([invite]);
    return received ?? null;
}

export default async function InvitePage({ params, searchParams }: Props) {
    const { id } = await params;
    const query = await searchParams;
    const token = typeof query.token === "string" ? query.token : undefined;
    const user = await getSessionUser();

    const invite = await loadInvite(id, token, user?.email);

    return (
        <div>
            <Header />
            <InviteView invite={invite} token={token ?? null} signedIn={user !== null} />
            <Footer />
        </div>
    );
}
