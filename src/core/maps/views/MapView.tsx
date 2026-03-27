"use client";

import { useCallback, useState } from "react";
import { Card } from "@/components/ui/card";
import { Map, MapClusterLayer, MapControls } from "@/components/ui/map";
import type { FeatureCollection, Point } from "geojson";

import { useSettingsStore } from "@/settings/stores/SettingsStore";
import { useMapStore } from "@/core/maps/stores/MapStore";
import { DEFAULT_CITY } from "@/core/maps/types/City";

type MapViewport = {
    center: [number, number];
    zoom: number;
    bearing?: number;
    pitch?: number;
};

export default function MapView() {
    const settingsStore = useSettingsStore();
    const {
        supermarkets,
        setLastBbox,
        savedSupermarkets,
        selectedSupermarket,
        setSelectedSupermarket,
        setUserLocation,
    } = useMapStore();

    const [viewport, setViewport] = useState<MapViewport>({
        center: DEFAULT_CITY.center,
        zoom: DEFAULT_CITY.zoom ?? 10,
    });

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

    const geoJson: FeatureCollection<Point> = {
        type: "FeatureCollection",
        features: supermarkets.map((s) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [s.longitude, s.latitude] },
            properties: { id: s.id, name: s.name, brand: s.brand },
        })),
    };

    return (
        <Card className="overflow-hidden" style={{ height: "600px" }}>
            <Map
                viewport={viewport}
                onViewportChange={handleViewportChange}
                theme={settingsStore.selectedDisplayMode === "dark" ? "dark" : "light"}
                minZoom={3}
                maxZoom={18}
            >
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

                <MapClusterLayer
                    data={geoJson}
                    clusterColors={["#4ade80", "#fbbf24", "#f87171"]}
                    pointColor="#4ade80"
                    onPointClick={(feature) => {
                        const match = supermarkets.find((s) => s.id === feature.properties?.id);
                        if (match) setSelectedSupermarket(match);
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
        </Card>
    );
}