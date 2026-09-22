import { useCallback, useEffect, useRef, useState } from "react";

// first click arms a key, a second click on the same key within the timeout confirms it
export function useConfirmClick(timeoutMs = 3000) {
    const [armed, setArmed] = useState<string | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearTimer = useCallback(() => {
        if (timer.current) {
            clearTimeout(timer.current);
            timer.current = null;
        }
    }, []);

    useEffect(() => clearTimer, [clearTimer]);

    const disarm = useCallback(() => {
        clearTimer();
        setArmed(null);
    }, [clearTimer]);

    const confirmClick = useCallback((key: string): boolean => {
        clearTimer();

        if (armed === key) {
            setArmed(null);
            return true;
        }

        setArmed(key);
        timer.current = setTimeout(() => {
            timer.current = null;
            setArmed(null);
        }, timeoutMs);

        return false;
    }, [armed, clearTimer, timeoutMs]);

    return { armed, confirmClick, disarm };
}
