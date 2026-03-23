import {useCallback, useState} from "react";
import {Card} from "@/components/ui/card";

import {useSettingsStore} from "@/settings/stores/SettingsStore";
import {useMapStore} from "@/core/maps/stores/MapStore";

import {Map, MapClusterLayer, MapControls} from "@/components/ui/map";
import {FeatureCollection} from "geojson";


export default function MapView () {

    const settingsStore = useSettingsStore();
    const [isLoading, setIsLoading] = useState();

    const {supermarkets, setLastBbox, lastBbox, savedSupermarkets, selectedSupermarket, setSelectedSupermarket, userLocation} = useMapStore();

    const onViewportChange = useCallback((viewport: any) => {
        if(!viewport.bounds) return;

        const { _ne, _sw } = viewport.bounds;
        setLastBbox([_sw.lng, _sw.lat, _ne.lng, _ne.lat]);
    }, [setLastBbox])

    const geoJson: FeatureCollection = {
        type: "FeatureCollection",
        features: supermarkets.map((s) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [s.longitude, s.latitude] },
            properties: { id: s.id, name: s.name, brand: s.brand },
        })),
    }

    return (
        <Card>
            <Map
                center={[-74.006, 40.7128]}
                viewport={{center: CITY}}
                onViewportChange={onViewportChange} // for what doe we even need that?
                loading={isLoading}
                zoom={10}
                theme={settingsStore.selectedDisplayMode === "dark" ? "dark" : "light"}
                minZoom={1}
                maxZoom={16}
            >
                <MapControls
                    showZoom={true}
                    showLocate={true}
                    showCompass={true}
                    showFullscreen={true}
                    onLocate={({longitude, latitude}) => {
                        console.log("Located at: ", longitude, latitude);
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
                />
            </Map>
        </Card>
    )
}