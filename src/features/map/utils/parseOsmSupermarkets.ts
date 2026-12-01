import type { SuperMarket } from "@/features/map/types/supermarket";

interface OsmElement {
    type: string;
    id: number;
    lat?: number;
    lon?: number;
    center?: { lat: number; lon: number };
    tags: Record<string, string>;
}

export interface OsmData {
    elements: OsmElement[];
}

export function parseOsmSupermarkets(data: OsmData): SuperMarket[] {
    return data.elements
        .filter((el) =>
            (el.type === "node" && el.lat !== undefined && el.lon !== undefined) ||
            (el.type === "way" && el.center !== undefined)
        )
        .map((el) => {
            const lat = el.lat ?? el.center!.lat;
            const lon = el.lon ?? el.center!.lon;
            const t = el.tags;
            return {
                id: el.id,
                name: t.name ?? t.brand ?? "Supermarkt",
                brand: (t.brand ?? t.name ?? "").toLowerCase(),
                longitude: lon,
                latitude: lat,
                address: t["addr:street"]
                    ? {
                          city: t["addr:city"] ?? "",
                          postcode: t["addr:postcode"] ?? "",
                          street: t["addr:street"] ?? "",
                          housenumber: t["addr:housenumber"] ?? "",
                      }
                    : undefined,
                openingHours: t.opening_hours,
                phone: t["contact:phone"] ?? t.phone,
                website: t["contact:website"] ?? t.website,
                wheelchair: t.wheelchair as SuperMarket["wheelchair"],
                internetAccess: t["internet_access"] === "wlan" || t["internet_access"] === "yes",
            };
        });
}
