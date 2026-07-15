"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Map, MapClusterLayer, MapControls, MapMarker, MarkerContent } from "@/core/maps/components/map";
import type { FeatureCollection, Point } from "geojson";
import { cn } from "@/lib/utils";

import { useSettingsStore } from "@/core/settings/stores/SettingsStore";
import { useMapStore } from "@/core/maps/stores/MapStore";
import { DEFAULT_CITY } from "@/core/maps/types/City";
import { RadiusCircleLayer } from "@/core/maps/components/RadiusCircleLayer";
import { parseOsmSupermarkets, type OsmData } from "@/core/maps/utils/parseOsmSupermarkets";
import reweData from "@/data/maps/rewe.json";
import lidlData from "@/data/maps/lidl.json";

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
        setSupermarkets,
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

    useEffect(() => {
        setSupermarkets([
            ...parseOsmSupermarkets(reweData as unknown as OsmData),
            ...parseOsmSupermarkets(lidlData as unknown as OsmData),
        ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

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