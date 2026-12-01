import {cookies} from "next/headers";
import {YourDataView} from "@/features/user/profile/views/ProfileView";
import {AUTH_COOKIE} from "@/features/auth/auth.constants";

// async so the login cookie, which the browser can't read, still shows whether it is stored.
export default async function Page() {
    const signedIn = (await cookies()).has(AUTH_COOKIE);

    return <YourDataView signedIn={signedIn} />;
}
