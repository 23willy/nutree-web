import citiesData from "@/data/models/city.json";

export interface City {
    id: string,
    label: string,
    center: [number, number],
    zoom?: number,
    country?: string
}

export const CITIES: City[] = citiesData as City[];
export const DEFAULT_CITY = CITIES[0];

export function findCity(id: string): City | undefined {
    return CITIES.find(city => city.id === id);
}
