import OnboardingView from "@/features/user/onboarding/views/OnboardingView";
import {getSessionUser} from "@/features/auth/session.server";

// async so name field in the can be prefilled
export default async function Page() {
    const user = await getSessionUser();

    return (
        <OnboardingView accountName={user?.name ?? ""}></OnboardingView>
    )
}