import ProfileView from "@/features/user/profile/views/ProfileView";
import {getSessionUser} from "@/features/auth/session.server";

// async so the name field can fall back to the account name, like onboarding
export default async function Page() {
    const user = await getSessionUser();

    return (
        <ProfileView accountName={user?.name ?? ""}></ProfileView>
    )
}
