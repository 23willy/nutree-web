let intentionalExit = false;

// own delete or leave closes the room, which must not read as revoked access
export async function withIntentionalExit(action: () => Promise<void>): Promise<void> {
    intentionalExit = true;

    try {
        await action();
    } catch (error) {
        intentionalExit = false;
        throw error;
    }
}

export function isIntentionalExit(): boolean {
    return intentionalExit;
}

export function resetIntentionalExit(): void {
    intentionalExit = false;
}
