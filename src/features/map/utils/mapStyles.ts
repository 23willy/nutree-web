import { addProtocol, StyleSpecification } from "maplibre-gl";

import { Flavor, layers, namedFlavor } from "@protomaps/basemaps";
import { Protocol } from "pmtiles";

const MAP_FILE = "hannover-2026-12-02.pmtiles";
const LABEL_LANGUAGE = "de";

export const HANNOVER_BOUNDS: [[number, number], [number, number]] = [[9.55, 52.25], [9.93, 52.5]];

const PAPER_COLOURS = {
    background: "#e9e4d8",
    earth: "#FCFAF5",
    park_a: "#d3e6c4",
    park_b: "#c2deb0",
    wood_a: "#cfe3c0",
    wood_b: "#bdd9ab",
    scrub_a: "#d8e6c8",
    scrub_b: "#c9dfb8",
    hospital: "#f8e6e0",
    industrial: "#f1ecdf",
    school: "#f6ecd6",
    pedestrian: "#f6f0e3",
    aerodrome: "#ece8dc",
    runway: "#e2ddcf",
    zoo: "#d3e6c4",
    military: "#eeeade",
    sand: "#f3e7c8",
    beach: "#f3e7c8",
    water: "#9fcfd8",
    buildings: "#ebe3d4",
    minor_service: "#ffffff",
    minor_a: "#ffffff",
    minor_b: "#ffffff",
    other: "#f3eee2",
    link: "#fff3d6",
    major: "#fff3d6",
    highway: "#f8dfa4",
    minor_casing: "#ddd5c4",
    minor_service_casing: "#e4ddce",
    link_casing: "#e2d2a8",
    major_casing_early: "#e2d2a8",
    major_casing_late: "#e2d2a8",
    highway_casing_early: "#d9bf7c",
    highway_casing_late: "#d9bf7c",
    railway: "#c9c1b2",
    roads_label_minor: "#8b8375",
    roads_label_minor_halo: "#ffffff",
    roads_label_major: "#6f685c",
    roads_label_major_halo: "#ffffff",
    subplace_label: "#6f685c",
    subplace_label_halo: "#FCFAF5",
    city_label: "#3a362f",
    city_label_halo: "#FCFAF5",
};

type MapStyles = {
    light: StyleSpecification;
    dark: StyleSpecification;
};

let mapStyles: MapStyles | null = null;

function paperFlavor(): Flavor {
    const flavor = { ...namedFlavor("light"), ...PAPER_COLOURS };
    flavor.bridges_minor = flavor.minor_a;
    flavor.bridges_link = flavor.link;
    flavor.bridges_major = flavor.major;
    flavor.bridges_highway = flavor.highway;
    flavor.bridges_other = flavor.other;
    flavor.bridges_minor_casing = flavor.minor_casing;
    flavor.bridges_link_casing = flavor.link_casing;
    flavor.bridges_major_casing = flavor.major_casing_late;
    flavor.bridges_highway_casing = flavor.highway_casing_late;
    return flavor;
}

function buildStyle(flavor: Flavor, icons: string): StyleSpecification {
    const atlas = window.location.origin + "/atlas/";
    return {
        version: 8,
        glyphs: atlas + "fonts/{fontstack}/{range}.pbf",
        sprite: atlas + "icons/" + icons,
        sources: {
            protomaps: {
                type: "vector",
                url: "pmtiles://" + atlas + MAP_FILE,
                attribution: "<a href='https://protomaps.com'>Protomaps</a> © <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a>",
            },
        },
        layers: layers("protomaps", flavor, { lang: LABEL_LANGUAGE }),
    };
}

// swaps the font the cluster labels ask for to one the atlas serves
export function atlasRequest(url: string) {
    return { url: url.replace("/fonts/Open Sans/", "/fonts/Noto Sans Medium/") };
}

// returns the light and dark map styles, built once in the browser
export function getMapStyles(): MapStyles | undefined {
    if (typeof window === "undefined") return undefined;
    if (mapStyles) return mapStyles;

    addProtocol("pmtiles", new Protocol().tile);
    mapStyles = {
        light: buildStyle(paperFlavor(), "light"),
        dark: buildStyle(namedFlavor("dark"), "dark"),
    };
    return mapStyles;
}