"use client"

import { useState } from "react"
import { motion } from "motion/react"
import { ChevronRight, MapPin } from "lucide-react"
import { Map, MapControls, MapMarker, MarkerContent } from "@/features/map/components/map"
import { City, DEFAULT_CITY } from "@/features/map/types/city"
import { RadiusCircleLayer } from "@/features/map/components/RadiusCircleLayer"
import { useTranslation } from "@/features/settings/hooks/useTranslation"
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { fieldFrameClass } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { spring } from "@/lib/springs"
import {getMapStyles, HANNOVER_BOUNDS} from "@/features/map/utils/mapStyles";

interface LocationPickerProps {
    city: City | null
    initialCoords?: [number, number] | null
    initialRadius?: number
    onLocationChange?: (coords: [number, number], radius: number) => void
    className?: string
}

const fmtRadius = (r: number) => r === 10 ? "10" : r.toFixed(1)

function isWebGLAvailable(): boolean {
    if (typeof window === "undefined") return false
    try {
        const canvas = document.createElement("canvas")
        return !!(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    } catch {
        return false
    }
}

// the ff slider for the search radius in km, shared by the map sheet and the no-webgl fallback.
function RadiusSlider({ value, onChange, label }: { value: number; onChange: (r: number) => void; label?: string }) {
    return (
        <Slider
            label={label}
            min={1}
            max={10}
            step={0.5}
            value={value}
            onChange={(v) => onChange(v as number)}
            formatValue={(v) => `${fmtRadius(v)} km`}
            className="h-9"
        />
    )
}

// a full-width preview row with the picked spot and radius; tapping it opens a bottom sheet with the draggable map and the radius slider.
export function LocationPicker({ city, initialCoords, initialRadius, onLocationChange, className }: LocationPickerProps) {
    const activeCity = city ?? DEFAULT_CITY

    const { translations, t } = useTranslation("map")
    const lp = translations.map?.locationPicker

    const [webglSupported] = useState(() => isWebGLAvailable())
    const [picked, setPicked] = useState<{ cityId: string; coords: [number, number] } | null>(
        initialCoords ? { cityId: activeCity.id, coords: initialCoords } : null
    )
    const [radius, setRadius] = useState(initialRadius ?? 5)
    const [isDragging, setIsDragging] = useState(false)

    // a spot dragged in another city no longer applies once the city changes
    const markerCoords = picked?.cityId === activeCity.id ? picked.coords : activeCity.center

    const atCityCenter = markerCoords[0] === activeCity.center[0] && markerCoords[1] === activeCity.center[1]
    const locationLine = atCityCenter
        ? t("map.locationPicker.atCityCenter", { city: activeCity.label, radius: fmtRadius(radius) })
        : t("map.locationPicker.atOwnSpot", { city: activeCity.label, radius: fmtRadius(radius) })

    const handleRadiusChange = (r: number) => {
        setRadius(r)
        onLocationChange?.(markerCoords, r)
    }

    const handleDrag = ({ lng, lat }: { lng: number; lat: number }) => {
        setPicked({ cityId: activeCity.id, coords: [lng, lat] })
    }

    const handleDragEnd = ({ lng, lat }: { lng: number; lat: number }) => {
        const coords: [number, number] = [lng, lat]
        setIsDragging(false)
        setPicked({ cityId: activeCity.id, coords })
        onLocationChange?.(coords, radius)
    }

    if (!webglSupported) {
        return (
            <div className={cn("rounded-xl border border-border bg-muted/10 p-4 space-y-3", className)}>
                <div className="flex items-center gap-2">
                    <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground">{activeCity.label}</span>
                    <span className="text-xs text-muted-foreground">{lp?.cityCenter}</span>
                </div>
                <RadiusSlider value={radius} onChange={handleRadiusChange} label={lp?.radius} />
                <p className="text-[10px] text-muted-foreground">
                    {lp?.webglUnavailable}
                </p>
            </div>
        )
    }

    return (
        <Sheet>
            <SheetTrigger asChild>
                <button
                    type="button"
                    className={cn(fieldFrameClass, "flex h-auto items-center gap-3 px-3 py-2.5 text-left", className)}
                >
                    <MapPin className="size-4 shrink-0 text-muted-foreground" />
                    <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-sm text-foreground">{lp?.setLocation}</span>
                        <span className="truncate text-xs text-muted-foreground">
                            {locationLine}
                        </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </button>
            </SheetTrigger>
            <SheetContent side="bottom" aria-describedby={undefined} className="mx-auto max-w-md rounded-t-2xl p-4 pb-6 data-[state=open]:duration-240 data-[state=closed]:duration-160">
                <SheetHeader className="p-0">
                    <SheetTitle>{lp?.setLocation}</SheetTitle>
                </SheetHeader>
                <div className="relative h-[min(55svh,420px)] overflow-hidden rounded-lg border border-border">
                    <Map
                        viewport={{ center: markerCoords, zoom: activeCity.zoom ?? 12 }}
                        styles={getMapStyles()}
                        maxBounds={HANNOVER_BOUNDS}
                        minZoom={10}
                        maxZoom={18}
                    >
                        <RadiusCircleLayer center={markerCoords} radius={radius} />
                        <MapControls showZoom position="bottom-right" />
                        <MapMarker
                            longitude={markerCoords[0]}
                            latitude={markerCoords[1]}
                            draggable
                            onDragStart={() => setIsDragging(true)}
                            onDrag={handleDrag}
                            onDragEnd={handleDragEnd}
                        >
                            <MarkerContent>
                                <motion.div
                                    className="relative flex items-center justify-center"
                                    animate={{ scale: isDragging ? 1.25 : 1 }}
                                    transition={spring.fast}
                                >
                                    {isDragging && (
                                        <div className="absolute w-4 h-4 rounded-full bg-emerald-400 motion-safe:animate-ping opacity-60" />
                                    )}
                                    <div className="w-4 h-4 rounded-full bg-emerald-400 border-2 border-white shadow-lg" />
                                </motion.div>
                            </MarkerContent>
                        </MapMarker>
                    </Map>
                </div>
                <RadiusSlider value={radius} onChange={handleRadiusChange} label={lp?.radius} />
                <SheetClose asChild>
                    <Button>{lp?.done}</Button>
                </SheetClose>
            </SheetContent>
        </Sheet>
    )
}
