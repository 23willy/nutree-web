import { DashboardView } from "@/features/dashboard/views/DashboardView";
import { getSessionUser } from "@/features/auth/session.server";

// async so the greeting has the first name on its first render
export default async function DashboardPage() {
    const user = await getSessionUser();

    return <DashboardView name={user?.name ?? ""}></DashboardView>;
}
