export interface PepetoQuantity {
    Unit?: Record<string, number>;
    accurate_grams?: number;
}

export interface PepetoProduct {
    entity_name: string;
    kg_verified: boolean;
    names: { de: string; en: string };
    price: number;           // cents
    original_price?: number; // cents — extended, not in Pepeto API
    currency: string;
    price_per_measure_unit: string;
    quantity_str: string;
    quantity: PepetoQuantity;
    valid_until?: string;    // ISO date string — extended, not in Pepeto API
    tags?: string[];         // extended, not in Pepeto API
}

// Matches Pepeto API response shape: Record<productId, product>
export type PepetoCatalog = Record<string, PepetoProduct>;

// Our offers data file shape: Record<brandId, catalog>
export type OffersData = Record<string, PepetoCatalog>;

// Flat derived type for rendering
export interface FlatOffer {
    id: string;
    supermarket: string; // matches id in supermarket_brands.json
    product: PepetoProduct;
}

export function flattenOffers(data: OffersData, brands: string[]): FlatOffer[] {
    const entries = brands.length > 0
        ? Object.entries(data).filter(([id]) => brands.includes(id))
        : Object.entries(data);

    return entries.flatMap(([supermarket, catalog]) =>
        Object.entries(catalog).map(([id, product]) => ({ id, supermarket, product }))
    );
}
