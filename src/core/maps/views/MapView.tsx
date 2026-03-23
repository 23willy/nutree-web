import { useCallback, useState } from "react";
import { Card } from "@/components/ui/card";

import { useSettingsStore } from "@/settings/stores/SettingsStore";
import { useMapStore } from "@/core/maps/stores/MapStore";

import { Map, MapClusterLayer, MapControls } from "@/components/ui/map";
import type {FeatureCollection, Point} from "geojson";

import { CITIES, DEFAULT_CITY, findCity, type City } from "@/core/maps/types/City"


export default function MapView () {

    const settingsStore = useSettingsStore();
    const [isLoading, setIsLoading] = useState();
    const [selectedCity, setCity] = useState<City>(DEFAULT_CITY);

    const {supermarkets, setLastBbox, lastBbox, savedSupermarkets, selectedSupermarket, setSelectedSupermarket, setUserLocation} = useMapStore();

    const onViewportChange = useCallback((viewport: any) => {
        if(!viewport.bounds) return;

        const { _ne, _sw } = viewport.bounds;
        setLastBbox([_sw.lng, _sw.lat, _ne.lng, _ne.lat]);
    }, [setLastBbox])

    const geoJson = {
        type: "FeatureCollection" as const,
        features: supermarkets.map((supermarket) => ({
            type: "Feature" as const,
            geometry: {
                type: "Point" as const,
                coordinates: [supermarket.longitude, supermarket.latitude],
            },
            properties: { id: supermarket.id, name: supermarket.name, brand: supermarket.brand },
        })),
    } satisfies FeatureCollection<Point>

    return (
        <Card>
            <Map
                center={[-74.006, 40.7128]}
                viewport={{center: selectedCity.center, zoom: selectedCity.zoom ?? 10}}
                onViewportChange={onViewportChange}
                loading={isLoading}
                theme={settingsStore.selectedDisplayMode === "dark" ? "dark" : "light"}
                minZoom={3}
                maxZoom={16}
            >
                <MapControls
                    showZoom={true}
                    showLocate={true}
                    showCompass={true}
                    showFullscreen={true}
                    onLocate={({longitude, latitude}) => {
                        setUserLocation([longitude, latitude]);
                    }}
                >

                </MapControls>
                <MapClusterLayer
                    data={geoJson}
                    clusterColors={["#4ade80", "#fbbf24", "#f87171"]}
                    pointColor="#4ade80"
                    onPointClick={(feature) => {
                        const supermarket = supermarkets.find((supermarket) => supermarket.id === feature.properties?.id)
                        if (supermarket) setSelectedSupermarket(supermarket)
                    }}
                ></MapClusterLayer>
            </Map>
        </Card>
    )
}