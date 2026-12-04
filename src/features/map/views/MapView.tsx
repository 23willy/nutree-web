"use client";

import { useCallback, useEffect, useState } from "react";
import { Map, MapClusterLayer, MapControls, MapMarker, MarkerContent } from "@/features/map/components/map";
import type { FeatureCollection, Point } from "geojson";
import { cn } from "@/lib/utils";

import { useMapStore } from "@/features/map/stores/MapStore";
import { DEFAULT_CITY } from "@/features/map/types/city";
import { RadiusCircleLayer } from "@/features/map/components/RadiusCircleLayer";
import { parseOsmSupermarkets, type OsmData } from "@/features/map/utils/parseOsmSupermarkets";
import { atlasRequest, getMapStyles, HANNOVER_BOUNDS } from "@/features/map/utils/mapStyles";
import reweData from "@/features/map/data/rewe.json";
import lidlData from "@/features/map/data/lidl.json";

type MapViewport = {
    center: [number, number];
    zoom: number;
    bearing?: number;
    pitch?: number;
};

interface MapViewProps {
    className?: string;
}

export default function MapView({ className }: MapViewProps = {}) {
    const {
        supermarkets,
        setSupermarkets,
        setLastBbox,
        selectedSupermarket,
        setSelectedSupermarket,
        preferredCity,
        preferredRadius,
        preferredSupermarketChains,
        activeFilters,
        setActiveFilters,
        userLocation,
    } = useMapStore();

    useEffect(() => {
        setSupermarkets([
            ...parseOsmSupermarkets(reweData as unknown as OsmData),
            ...parseOsmSupermarkets(lidlData as unknown as OsmData),
        ]);
    }, [setSupermarkets]);

    const [viewport, setViewport] = useState<MapViewport>(() => ({
        center: userLocation ?? preferredCity?.center ?? DEFAULT_CITY.center,
        zoom: preferredCity?.zoom ?? DEFAULT_CITY.zoom ?? 12
    }));

    const handleViewportChange = useCallback(
        (vp: MapViewport & { bounds?: { _ne: { lng: number; lat: number }; _sw: { lng: number; lat: number } } }) => {
            setViewport(vp);
            if (vp.bounds) {
                const { _ne, _sw } = vp.bounds;
                setLastBbox([_sw.lng, _sw.lat, _ne.lng, _ne.lat]);
            }
        },
        [setLastBbox]
    );

    const effectiveBrands = activeFilters.brands?.length
        ? activeFilters.brands
        : preferredSupermarketChains;

    const filteredSupermarkets = effectiveBrands.length > 0
        ? supermarkets.filter((s) => effectiveBrands.includes(s.brand.toLowerCase()))
        : supermarkets;

    const toGeoJson = (items: typeof filteredSupermarkets): FeatureCollection<Point> => ({
        type: "FeatureCollection",
        features: items.map((s) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [s.longitude, s.latitude] },
            properties: { id: s.id, name: s.name, brand: s.brand },
        })),
    });

    const reweGeoJson = toGeoJson(filteredSupermarkets.filter((s) => s.brand === "rewe"));
    const lidlGeoJson = toGeoJson(filteredSupermarkets.filter((s) => s.brand === "lidl"));

    const circleCenter = userLocation ?? preferredCity?.center ?? DEFAULT_CITY.center;

    return (
        <div className={cn("overflow-hidden relative", className ?? "h-100 md:h-137.5 lg:h-150")}>
            <Map
                viewport={viewport}
                onViewportChange={handleViewportChange}
                styles={getMapStyles()}
                transformRequest={atlasRequest}
                maxBounds={HANNOVER_BOUNDS}
                minZoom={6}
                maxZoom={18}
            >
                <RadiusCircleLayer center={circleCenter} radius={preferredRadius} />

                <MapControls
                    showZoom
                    showCompass
                    showFullscreen
                />

                {userLocation && (
                    <MapMarker longitude={userLocation[0]} latitude={userLocation[1]}>
                        <MarkerContent>
                            <div className="w-3 h-3 rounded-full bg-emerald-400 border-2 border-white shadow-lg" />
                        </MarkerContent>
                    </MapMarker>
                )}

                {selectedSupermarket && (
                    <MapMarker longitude={selectedSupermarket.longitude} latitude={selectedSupermarket.latitude}>
                        <MarkerContent>
                            <div className="size-6 rounded-full border-2 border-foreground"></div>
                        </MarkerContent>
                    </MapMarker>
                )}

                <MapClusterLayer
                    data={reweGeoJson}
                    clusterColors={["#fca5a5", "#e2001a", "#7f1d1d"]}
                    pointColor="#e2001a"
                    onPointClick={(feature) => {
                        const match = supermarkets.find((s) => s.id === feature.properties?.id);
                        if (match) {
                            setSelectedSupermarket(match);
                            setActiveFilters({ brands: [match.brand.toLowerCase()] });
                        }
                    }}
                />
                <MapClusterLayer
                    data={lidlGeoJson}
                    clusterColors={["#bfdbfe", "#0050aa", "#1e3a5f"]}
                    pointColor="#0050aa"
                    onPointClick={(feature) => {
                        const match = supermarkets.find((s) => s.id === feature.properties?.id);
                        if (match) {
                            setSelectedSupermarket(match);
                            setActiveFilters({ brands: [match.brand.toLowerCase()] });
                        }
                    }}
                />
            </Map>

        </div>
    );
}