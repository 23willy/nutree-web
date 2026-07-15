"use client"

import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from "framer-motion"
import { Map, MapControls, MapMarker, MarkerContent } from "@/core/maps/components/map"
import { useSettingsStore } from "@/core/settings/stores/SettingsStore"
import { City, DEFAULT_CITY } from "@/core/maps/types/City"
import type { MapRef } from "@/core/maps/components/map"
import { RadiusCircleLayer } from "@/core/maps/components/RadiusCircleLayer"
import { useTranslation } from "@/core/settings/hooks/useTranslation"

interface LocationPickerProps {
    city: City | null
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

function RadiusSlider({ value, onChange }: { value: number; onChange: (r: number) => void }) {
    return (
        <div className="flex items-center gap-3 w-full">
            <span className="text-[10px] text-muted-foreground w-4 shrink-0">1</span>
            <div className="relative flex-1 h-4 flex items-center">
                <input
                    type="range"
                    min={1}
                    max={10}
                    step={0.5}
                    value={value}
                    onChange={(e) => onChange(Number(e.target.value))}
                    className="w-full appearance-none h-[3px] rounded-full outline-none cursor-pointer
                        bg-border
                        [&::-webkit-slider-thumb]:appearance-none
                        [&::-webkit-slider-thumb]:w-3.5
                        [&::-webkit-slider-thumb]:h-3.5
                        [&::-webkit-slider-thumb]:rounded-full
                        [&::-webkit-slider-thumb]:bg-emerald-400
                        [&::-webkit-slider-thumb]:border-2
                        [&::-webkit-slider-thumb]:border-background
                        [&::-webkit-slider-thumb]:shadow-sm
                        [&::-webkit-slider-thumb]:transition-transform
                        [&::-webkit-slider-thumb]:hover:scale-125
                        [&::-moz-range-thumb]:w-3.5
                        [&::-moz-range-thumb]:h-3.5
                        [&::-moz-range-thumb]:rounded-full
                        [&::-moz-range-thumb]:bg-emerald-400
                        [&::-moz-range-thumb]:border-2
                        [&::-moz-range-thumb]:border-background
                        [&::-moz-range-thumb]:shadow-sm"
                    style={{
                        background: `linear-gradient(to right, rgb(52 211 153) 0%, rgb(52 211 153) ${((value - 1) / 9) * 100}%, var(--border) ${((value - 1) / 9) * 100}%, var(--border) 100%)`
                    }}
                />
            </div>
            <span className="text-[10px] text-muted-foreground w-6 shrink-0">10</span>
        </div>
    )
}

export function LocationPicker({ city, onLocationChange, className }: LocationPickerProps) {
    const settingsStore = useSettingsStore()
    const containerRef = useRef<HTMLDivElement>(null)
    const mapRef = useRef<MapRef>(null)

    const activeCity = city ?? DEFAULT_CITY

    const { translations } = useTranslation("map")
    const lp = translations.map?.locationPicker

    const [webglSupported] = useState(() => isWebGLAvailable())
    const [isExpanded, setIsExpanded] = useState(false)
    const [isHovered, setIsHovered] = useState(false)
    const [markerCoords, setMarkerCoords] = useState<[number, number]>(activeCity.center)
    const [radius, setRadius] = useState(5)
    const [isTeleporting, setIsTeleporting] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const isFirstRender = useRef(true)

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            return
        }
        setMarkerCoords(activeCity.center)
        setIsTeleporting(true)
        const timer = setTimeout(() => {
            mapRef.current?.jumpTo({ center: activeCity.center, zoom: activeCity.zoom ?? 12 })
            setIsTeleporting(false)
        }, 350)
        return () => clearTimeout(timer)
    }, [activeCity.center, activeCity.id, activeCity.zoom])

    const mouseX = useMotionValue(0)
    const mouseY = useMotionValue(0)
    const rotateX = useTransform(mouseY, [-50, 50], [8, -8])
    const rotateY = useTransform(mouseX, [-50, 50], [-8, 8])
    const springRotateX = useSpring(rotateX, { stiffness: 300, damping: 30 })
    const springRotateY = useSpring(rotateY, { stiffness: 300, damping: 30 })

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!containerRef.current || isExpanded) return
        const rect = containerRef.current.getBoundingClientRect()
        mouseX.set(e.clientX - (rect.left + rect.width / 2))
        mouseY.set(e.clientY - (rect.top + rect.height / 2))
    }

    const handleMouseLeave = () => {
        mouseX.set(0)
        mouseY.set(0)
        setIsHovered(false)
    }

    const handleExpand = () => {
        if (isExpanded) return
        setIsExpanded(true)
        mouseX.set(0)
        mouseY.set(0)
    }

    const handleCollapse = (e: React.MouseEvent) => {
        e.stopPropagation()
        setIsExpanded(false)
    }

    const handleRadiusChange = (r: number) => {
        setRadius(r)
        onLocationChange?.(markerCoords, r)
    }

    const handleDragStart = () => setIsDragging(true)

    const handleDrag = ({ lng, lat }: { lng: number; lat: number }) => {
        setMarkerCoords([lng, lat])
    }

    const handleDragEnd = ({ lng, lat }: { lng: number; lat: number }) => {
        const coords: [number, number] = [lng, lat]
        setIsDragging(false)
        setMarkerCoords(coords)
        onLocationChange?.(coords, radius)
    }

    if (!webglSupported) {
        return (
            <div className={`rounded-xl border border-border bg-muted/10 p-4 space-y-3 ${className}`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-400 shrink-0">
                            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" />
                            <circle cx="12" cy="10" r="3" />
                        </svg>
                        <span className="text-sm font-medium text-foreground">{activeCity.label}</span>
                        <span className="text-xs text-muted-foreground">{lp?.cityCenter}</span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-400">{fmtRadius(radius)} km</span>
                </div>
                <RadiusSlider value={radius} onChange={handleRadiusChange} />
                <p className="text-[10px] text-muted-foreground">
                    {lp?.webglUnavailable}
                </p>
            </div>
        )
    }

    return (
        <motion.div
            ref={containerRef}
            className={`relative cursor-pointer select-none ${className}`}
            style={{ perspective: 1000 }}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={handleMouseLeave}
            onClick={handleExpand}
        >
            <motion.div
                className="relative overflow-hidden rounded-2xl border border-border bg-background"
                style={{
                    rotateX: isExpanded ? 0 : springRotateX,
                    rotateY: isExpanded ? 0 : springRotateY,
                    transformStyle: "preserve-3d",
                }}
                animate={{
                    width: isExpanded ? 360 : 240,
                    height: isExpanded ? 380 : 140,
                }}
                transition={{ type: "spring", stiffness: 400, damping: 35 }}
            >
                {/* Collapsed overlay */}
                {!isExpanded && (
                    <div className="absolute inset-0 z-10 flex flex-col justify-between p-5 pointer-events-none">
                        <div className="flex items-start justify-between">
                            <svg
                                width="18" height="18" viewBox="0 0 24 24"
                                fill="none" stroke="currentColor" strokeWidth="2"
                                strokeLinecap="round" strokeLinejoin="round"
                                className="text-emerald-400"
                            >
                                <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                                <line x1="9" x2="9" y1="3" y2="18" />
                                <line x1="15" x2="15" y1="6" y2="21" />
                            </svg>
                            <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-foreground/5">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                <span className="text-[10px] font-medium text-muted-foreground tracking-wide uppercase">
                                    {activeCity.label}
                                </span>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <motion.h3
                                className="text-foreground font-medium text-sm tracking-tight"
                                animate={{ x: isHovered ? 4 : 0 }}
                                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                            >
                                {lp?.setLocation}
                            </motion.h3>
                            <p className="text-muted-foreground text-xs">
                                {markerCoords[1].toFixed(4)}° N, {markerCoords[0].toFixed(4)}° E · {fmtRadius(radius)} km
                            </p>
                            <motion.div
                                className="h-px bg-linear-to-r from-emerald-500/50 via-emerald-400/30 to-transparent"
                                animate={{ scaleX: isHovered ? 1 : 0.3, originX: 0 }}
                                transition={{ duration: 0.4 }}
                            />
                        </div>
                    </div>
                )}

                {/* Gradient overlay collapsed */}
                {!isExpanded && (
                    <div className="absolute inset-0 bg-linear-to-br from-muted/20 via-transparent to-muted/40 z-5 pointer-events-none" />
                )}

                {/* Teleport overlay */}
                <AnimatePresence>
                    {isTeleporting && (
                        <motion.div
                            className="absolute inset-0 z-30 flex items-center justify-center bg-background/70 backdrop-blur-sm pointer-events-none"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                        >
                            <div className="flex gap-1">
                                <span className="size-1.5 rounded-full bg-muted-foreground/60 animate-pulse" />
                                <span className="size-1.5 rounded-full bg-muted-foreground/60 animate-pulse [animation-delay:150ms]" />
                                <span className="size-1.5 rounded-full bg-muted-foreground/60 animate-pulse [animation-delay:300ms]" />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Map */}
                <div
                    className="absolute inset-0"
                    style={{
                        bottom: isExpanded ? 72 : 0,
                        opacity: isExpanded ? 1 : 0.15,
                        pointerEvents: isExpanded ? "auto" : "none"
                    }}
                >
                    <Map
                        ref={mapRef}
                        viewport={{ center: activeCity.center, zoom: activeCity.zoom ?? 12 }}
                        theme={settingsStore.selectedDisplayMode === "dark" ? "dark" : "light"}
                        minZoom={10}
                        maxZoom={18}
                    >
                        <RadiusCircleLayer center={markerCoords} radius={radius} />
                        {isExpanded && (
                            <MapControls showZoom position="bottom-right" />
                        )}
                        <MapMarker
                            longitude={markerCoords[0]}
                            latitude={markerCoords[1]}
                            draggable
                            onDragStart={handleDragStart}
                            onDrag={handleDrag}
                            onDragEnd={handleDragEnd}
                        >
                            <MarkerContent>
                                <motion.div
                                    className="relative flex items-center justify-center"
                                    animate={{ scale: isDragging ? 1.25 : 1 }}
                                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                                >
                                    {isDragging && (
                                        <div className="absolute w-4 h-4 rounded-full bg-emerald-400 animate-ping opacity-60" />
                                    )}
                                    <div className="w-4 h-4 rounded-full bg-emerald-400 border-2 border-white shadow-lg" />
                                </motion.div>
                            </MarkerContent>
                        </MapMarker>
                    </Map>
                </div>

                {/* Expanded bottom bar — radius slider + done */}
                {isExpanded && (
                    <div className="absolute bottom-0 left-0 right-0 z-10 px-4 pt-3 pb-3 bg-background/95 backdrop-blur-sm border-t border-border">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wide">{lp?.radius}</span>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-emerald-400">{fmtRadius(radius)} km</span>
                                <button
                                    type="button"
                                    onClick={handleCollapse}
                                    className="text-[10px] text-muted-foreground hover:text-foreground transition-colors border border-border rounded px-2 py-0.5"
                                >
                                    {lp?.done}
                                </button>
                            </div>
                        </div>
                        <div onClick={(e) => e.stopPropagation()}>
                            <RadiusSlider value={radius} onChange={handleRadiusChange} />
                        </div>
                    </div>
                )}
            </motion.div>

            {/* Click hint */}
            {!isExpanded && (
                <motion.p
                    className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-muted-foreground whitespace-nowrap"
                    animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 4 }}
                    transition={{ duration: 0.2 }}
                >
                    {lp?.clickHint}
                </motion.p>
            )}
        </motion.div>
    )
}