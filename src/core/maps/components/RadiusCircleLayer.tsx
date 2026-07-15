"use client"

import { useEffect } from "react"
import type { GeoJSONSource } from "maplibre-gl"
import { useMap } from "@/core/maps/components/map"

export function generateCircle(center: [number, number], radiusKm: number, points = 64) {
    const [lng, lat] = center
    const coords: [number, number][] = []
    for (let i = 0; i < points; i++) {
        const angle = (i / points) * 2 * Math.PI
        const dx = (radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180))) * Math.cos(angle)
        const dy = (radiusKm / 111.32) * Math.sin(angle)
        coords.push([lng + dx, lat + dy])
    }
    coords.push(coords[0])
    return { type: "Feature" as const, geometry: { type: "Polygon" as const, coordinates: [coords] }, properties: {} }
}

export function RadiusCircleLayer({ center, radius }: { center: [number, number]; radius: number }) {
    const { map, isLoaded } = useMap()

    // Add source + layers once, remove on unmount
    useEffect(() => {
        if (!map || !isLoaded) return
        map.addSource("radius-circle", { type: "geojson", data: generateCircle(center, radius) })
        map.addLayer({ id: "radius-circle-fill", type: "fill", source: "radius-circle", paint: { "fill-color": "#34d399", "fill-opacity": 0.12 } })
        map.addLayer({ id: "radius-circle-line", type: "line", source: "radius-circle", paint: { "line-color": "#34d399", "line-width": 1.5, "line-opacity": 0.7 } })
        return () => {
            try {
                if (map.getLayer("radius-circle-line")) map.removeLayer("radius-circle-line")
                if (map.getLayer("radius-circle-fill")) map.removeLayer("radius-circle-fill")
                if (map.getSource("radius-circle")) map.removeSource("radius-circle")
            } catch { /* map already removed */ }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, isLoaded])

    // Update data whenever center or radius changes
    useEffect(() => {
        if (!map || !isLoaded) return
        ;(map.getSource("radius-circle") as GeoJSONSource | undefined)?.setData(generateCircle(center, radius))
    }, [map, isLoaded, center, radius])

    return null
}