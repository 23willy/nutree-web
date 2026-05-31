"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Map, MapClusterLayer, MapControls, MapMarker, MarkerContent } from "@/components/ui/map";
import type { FeatureCollection, Point } from "geojson";
import { cn } from "@/lib/utils";

import { useSettingsStore } from "@/settings/stores/SettingsStore";
import { useMapStore } from "@/core/maps/stores/MapStore";
import { DEFAULT_CITY } from "@/core/maps/types/City";
import { RadiusCircleLayer } from "@/core/maps/components/RadiusCircleLayer";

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
    const settingsStore = useSettingsStore();
    const {
        supermarkets,
        setLastBbox,
        selectedSupermarket,
        setSelectedSupermarket,
        setUserLocation,
        preferredCity,
        preferredRadius,
        preferredSupermarketChains,
        activeFilters,
        setActiveFilters,
        userLocation,
    } = useMapStore();

    const [viewport, setViewport] = useState<MapViewport>({
        center: DEFAULT_CITY.center,
        zoom: DEFAULT_CITY.zoom ?? 12,
    });

    const viewportInitialized = useRef(false);
    useEffect(() => {
        if (viewportInitialized.current) return;
        viewportInitialized.current = true;
        setViewport({
            center: userLocation ?? preferredCity?.center ?? DEFAULT_CITY.center,
            zoom: preferredCity?.zoom ?? DEFAULT_CITY.zoom ?? 12,
        });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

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

    const geoJson: FeatureCollection<Point> = {
        type: "FeatureCollection",
        features: filteredSupermarkets.map((s) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [s.longitude, s.latitude] },
            properties: { id: s.id, name: s.name, brand: s.brand },
        })),
    };

    const circleCenter = userLocation ?? preferredCity?.center ?? DEFAULT_CITY.center;

    return (
        <div className={cn("overflow-hidden relative", className ?? "h-100 md:h-137.5 lg:h-150")}>
            <Map
                viewport={viewport}
                onViewportChange={handleViewportChange}
                theme={settingsStore.selectedDisplayMode === "dark" ? "dark" : "light"}
                minZoom={6}
                maxZoom={18}
            >
                <RadiusCircleLayer center={circleCenter} radius={preferredRadius} />

                <MapControls
                    showZoom
                    showLocate
                    showCompass
                    showFullscreen
                    onLocate={({ longitude, latitude }) => {
                        setUserLocation([longitude, latitude]);
                        setViewport((v) => ({ ...v, center: [longitude, latitude], zoom: 13 }));
                    }}
                />

                {userLocation && (
                    <MapMarker longitude={userLocation[0]} latitude={userLocation[1]}>
                        <MarkerContent>
                            <div className="w-3 h-3 rounded-full bg-emerald-400 border-2 border-white shadow-lg" />
                        </MarkerContent>
                    </MapMarker>
                )}

                <MapClusterLayer
                    data={geoJson}
                    clusterColors={["#4ade80", "#fbbf24", "#f87171"]}
                    pointColor="#4ade80"
                    onPointClick={(feature) => {
                        const match = supermarkets.find((s) => s.id === feature.properties?.id);
                        if (match) {
                            setSelectedSupermarket(match);
                            setActiveFilters({ brands: [match.brand.toLowerCase()] });
                        }
                    }}
                />
            </Map>

            {selectedSupermarket && (
                <div className="absolute bottom-4 left-4 z-10 rounded-lg bg-white px-3 py-2 shadow-md text-sm">
                    <strong>{selectedSupermarket.name}</strong>
                    <span className="ml-2 text-muted-foreground">{selectedSupermarket.brand}</span>
                    <button
                        className="ml-3 text-xs text-gray-400 hover:text-gray-600"
                        onClick={() => setSelectedSupermarket(null)}
                    >
                        ✕
                    </button>
                </div>
            )}
        </div>
    );
}