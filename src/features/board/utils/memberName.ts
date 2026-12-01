import { MemberSummary } from "@/features/board/types";

// display name with email fallback, empty for deleted accounts
export function memberName(member: MemberSummary): string {
    return member.name || member.email;
}
