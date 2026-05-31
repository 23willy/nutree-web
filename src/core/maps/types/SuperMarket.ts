import supermarketBrandsData from "@/data/models/supermarket_brands.json";
import { z } from "zod";

export interface SuperMarket {
    id: number,
    name: string,
    brand: string,
    longitude: number,
    latitude: number,
    address?: {
        city: string,
        postcode: string,
        street: string,
        housenumber: string
    },
    openingHours?: string,
    phone?: string,
    website?: string,
    wheelchair?: "yes" | "limited" | "no",
    internetAccess?: boolean,
}

// TODO: Add this later
export interface SupermarketFilters {
    brands?: string[],
    radius?: number,
    center?: [number, number]
}

const SupermarketBrandSchema = z.object({
    id: z.string(),
    label: z.string(),
});

export type SupermarketBrand = z.infer<typeof SupermarketBrandSchema>;

export const SUPERMARKET_BRANDS: SupermarketBrand[] = z.array(SupermarketBrandSchema).parse(supermarketBrandsData);