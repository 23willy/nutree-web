export interface City {
    id: string,
    label: string,
    center: [number, number],
    zoom?: number,
    country?: string
}