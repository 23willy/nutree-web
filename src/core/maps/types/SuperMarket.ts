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

export type SupermarketBrand = "REWE" | "LIDL" | "Aldi" | "Edeka" | "Kaufland"