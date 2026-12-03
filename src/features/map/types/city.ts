import citiesData from "@/features/map/data/city.json";
import { z } from "zod";

const CitySchema = z.object({
    id: z.string(),
    label: z.string(),
    center: z.tuple([z.number(), z.number()]),
    zoom: z.number().optional(),
    country: z.string().optional(),
    comingSoon: z.boolean().optional(),
});

export type City = z.infer<typeof CitySchema>;

export const CITIES: City[] = z.array(CitySchema).parse(citiesData);
export const DEFAULT_CITY = CITIES[0];

export function findCity(id: string): City | undefined {
    return CITIES.find(city => city.id === id);
}
