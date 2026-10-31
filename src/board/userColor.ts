// stable cursor colour per user id: the id hashes to a hue, returned as #rrggbb because the yjs caret plugin only accepts 6-digit hex (it appends alpha for selections).
export function userColorFromId(id: string): string {
    let hash = 0;

    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }

    const hue = Math.abs(hash) % 360;
    const saturation = 0.7;
    const lightness = 0.6;
    const a = saturation * Math.min(lightness, 1 - lightness);

    const channel = (n: number) => {
        const k = (n + hue / 30) % 12;
        const value = lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(value * 255).toString(16).padStart(2, "0");
    };

    return `#${channel(0)}${channel(8)}${channel(4)}`;
}
