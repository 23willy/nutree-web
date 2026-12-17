import { DashboardView } from "@/features/dashboard/views/DashboardView";
import { getSessionUser } from "@/features/auth/session.server";

type Props = {
    searchParams: Promise<{ emailVerified?: string | string[] }>;
};

// async so the greeting has the first name on its first render
export default async function DashboardPage({ searchParams }: Props) {
    const user = await getSessionUser();
    const { emailVerified } = await searchParams;

    return <DashboardView name={user?.name ?? ""} emailVerified={typeof emailVerified === "string" ? emailVerified : ""}></DashboardView>;
}
