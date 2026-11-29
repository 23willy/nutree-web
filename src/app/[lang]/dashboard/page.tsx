import { DashboardView } from "@/core/dashboard/views/DashboardView";
import { getSessionUser } from "@/core/auth/session.server";

// async so the greeting has the first name on its first render
export default async function DashboardPage() {
    const user = await getSessionUser();

    return <DashboardView name={user?.name ?? ""}></DashboardView>;
}
