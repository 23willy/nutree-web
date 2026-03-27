import supermarketBrandsData from "@/data/models/supermarket_brands.json";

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
    openingHours?: string
}

// TODO: Add this later
export interface SupermarketFilters {
    brands?: string[],
    radius?: number,
    center?: [number, number]
}

export interface SupermarketBrand {
    id: string,
    label: string,
}

export const SUPERMARKET_BRANDS: SupermarketBrand[] = supermarketBrandsData as SupermarketBrand[];