// Glassmorphism Folder Cards - https://21st.dev/@kedhareswer/components/glass-folder-cards by Kedhareswer Naidu
"use client";

import * as React from "react";

import Image, { type StaticImageData } from "next/image";

import { flushSync } from "react-dom";
import { X } from "lucide-react";

import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { useGSAP } from "@gsap/react";

import { DropdownContent, DropdownMenu, DropdownTrigger } from "@/components/ui/dropdown";
import { MenuItem } from "@/components/ui/menu-item";
import { useTranslation } from "@/features/settings/hooks/useTranslation";

import "@/components/glass-folder-cards.css";

export type ArtPreset = "aurora" | "ember" | "dusk" | "glacier" | "verdant";

export type ArtRecipe = {
    style: "marble" | "streak";
    colors: string[];
    scale?: number;
    warp?: number;
    angle?: number;
    gloss?: number;
    veins?: number;
};

export type FolderArt = ArtPreset | ArtRecipe | "none";

export type FolderFile = {
    name: string;
    meta?: string;
    was?: string;
    art?: ArtPreset | ArtRecipe;
    image?: string;
    id?: string;
    tone?: "light" | "dark";
};

export type FolderMenuItem = {
    label: string;
    onSelect?: () => void;
    danger?: boolean;
};

export type GlassFolderProps = {
    label?: string;
    meta?: string;
    art?: FolderArt;
    seed?: number;
    image?: string | StaticImageData;
    files?: FolderFile[];
    action?: "add" | "more" | "none";
    onAdd?: (files: FolderFile[]) => FolderFile | void;
    onFilesChange?: (files: FolderFile[]) => void;
    onCreate?: (text: string) => Promise<boolean> | boolean;
    createPlaceholder?: string;
    createLabel?: string;
    menu?: FolderMenuItem[];
    labelPlacement?: "bottom-left" | "top-left" | "top-right";
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    onFileSelect?: (file: FolderFile, index: number) => void;
    acceptsDrop?: (dropped: FolderFile, target: FolderFile) => boolean;
    onDrop?: (dropped: FolderFile, target: FolderFile) => void;
    canDelete?: (file: FolderFile) => boolean;
    onDelete?: (file: FolderFile) => void;
    canShare?: (file: FolderFile) => boolean;
    onShare?: (file: FolderFile, respawn: () => void) => void;
    width?: number;
    appear?: boolean;
    appearDelay?: number;
    className?: string;
    style?: React.CSSProperties;
};

export const ART_PRESETS: Record<ArtPreset, ArtRecipe> = {
    aurora: {
        style: "streak",
        colors: ["#f4efe9", "#e9c2b8", "#c2433f", "#2a1e2a", "#22395e", "#6f97c2", "#e5edf4"],
        scale: 0.7,
        warp: 1.4,
        angle: -0.62,
        gloss: 0.18,
        veins: 0,
    },
    ember: {
        style: "marble",
        colors: ["#07090c", "#16252c", "#3d5f68", "#1a1416", "#a3201a", "#ef4a2b", "#ff8a5c"],
        scale: 0.62,
        warp: 3.2,
        angle: -0.5,
        gloss: 0.55,
        veins: 0.6,
    },
    dusk: {
        style: "marble",
        colors: ["#120c18", "#3e2850", "#8f6c9c", "#2b1a24", "#b3502f", "#eab08a", "#fbe7d2"],
        scale: 0.75,
        warp: 3.6,
        angle: 0.8,
        gloss: 0.5,
        veins: 0.5,
    },
    glacier: {
        style: "streak",
        colors: ["#f7f8fa", "#d9e2ea", "#9fb4c7", "#e8edf2", "#bccbd8", "#ffffff"],
        scale: 0.7,
        warp: 1.6,
        angle: 0.35,
        gloss: 0.25,
        veins: 0,
    },
    verdant: {
        style: "marble",
        colors: ["#070b08", "#173024", "#4f7a5a", "#141812", "#a7843a", "#e9cf87", "#fbf3d6"],
        scale: 0.7,
        warp: 3.4,
        angle: 2.1,
        gloss: 0.5,
        veins: 0.5,
    },
};

// turns #rgb or #rrggbb into an rgb triple, unreadable values become mid grey
export function hexToRgb(hex: string): [number, number, number] {
    let digits = hex.trim().replace(/^#/, "");

    if (digits.length === 3) {
        digits = digits[0] + digits[0] + digits[1] + digits[1] + digits[2] + digits[2];
    }

    let value = 0x808080;
    if (/^[0-9a-f]{6}$/i.test(digits)) {
        value = parseInt(digits, 16);
    }

    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

// returns a seeded random number generator (mulberry32)
export function rng(seed: number): () => number {
    let state = seed >>> 0;

    return function next() {
        state = (state + 0x6d2b79f5) >>> 0;
        let mixed = state;
        mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
}

// returns a stable number for a string, so a file's art follows its name
export function hashString(text: string): number {
    let hash = 2166136261;

    for (let index = 0; index < text.length; index++) {
        hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
    }

    return hash >>> 0;
}

// clamps a number between 0 and 1
function clamp01(value: number): number {
    return Math.min(1, Math.max(0, value));
}

// returns seeded fractal noise: gradient noise summed over octaves, rotated between each
function makeFbm(seed: number): (x: number, y: number, octaves: number) => number {
    const random = rng(seed);
    const permutation = new Uint8Array(512);
    const gradients = new Float32Array(512);
    const order: number[] = [];

    for (let index = 0; index < 256; index++) {
        order.push(index);
    }

    for (let index = 255; index > 0; index--) {
        const swapWith = Math.floor(random() * (index + 1));
        const kept = order[index];
        order[index] = order[swapWith];
        order[swapWith] = kept;
    }

    for (let index = 0; index < 512; index++) {
        permutation[index] = order[index & 255];
    }

    for (let index = 0; index < 256; index++) {
        const angle = random() * Math.PI * 2;
        gradients[index * 2] = Math.cos(angle);
        gradients[index * 2 + 1] = Math.sin(angle);
    }

    function noise(x: number, y: number): number {
        const cellX = Math.floor(x);
        const cellY = Math.floor(y);
        const offsetX = x - cellX;
        const offsetY = y - cellY;
        const wrappedX = cellX & 255;
        const wrappedY = cellY & 255;

        const corner00 = permutation[wrappedX + permutation[wrappedY]] * 2;
        const corner10 = permutation[wrappedX + 1 + permutation[wrappedY]] * 2;
        const corner01 = permutation[wrappedX + permutation[wrappedY + 1]] * 2;
        const corner11 = permutation[wrappedX + 1 + permutation[wrappedY + 1]] * 2;

        const dot00 = gradients[corner00] * offsetX + gradients[corner00 + 1] * offsetY;
        const dot10 = gradients[corner10] * (offsetX - 1) + gradients[corner10 + 1] * offsetY;
        const dot01 = gradients[corner01] * offsetX + gradients[corner01 + 1] * (offsetY - 1);
        const dot11 = gradients[corner11] * (offsetX - 1) + gradients[corner11 + 1] * (offsetY - 1);

        const fadeX = offsetX * offsetX * offsetX * (offsetX * (offsetX * 6 - 15) + 10);
        const fadeY = offsetY * offsetY * offsetY * (offsetY * (offsetY * 6 - 15) + 10);

        return dot00 + fadeX * (dot10 - dot00) + fadeY * (dot01 - dot00 + fadeX * (dot11 - dot01 - dot10 + dot00));
    }

    return function fbm(x: number, y: number, octaves: number): number {
        let sum = 0;
        let amplitude = 0.5;
        let sampleX = x;
        let sampleY = y;

        for (let octave = 0; octave < octaves; octave++) {
            sum += amplitude * noise(sampleX, sampleY);
            const rotatedX = 1.6 * sampleX + 1.2 * sampleY + 7.1;
            sampleY = -1.2 * sampleX + 1.6 * sampleY + 3.3;
            sampleX = rotatedX;
            amplitude *= 0.5;
        }

        return sum;
    };
}

export type ArtJob = {
    width: number;
    height: number;
    pixels: Uint8ClampedArray;
    step: (rows: number) => boolean;
};

// paints an artwork in steps: a twice domain-warped noise field, lit like a liquid surface
export function createArtJob(width: number, height: number, recipe: ArtRecipe, seed: number): ArtJob {
    const imageWidth = Math.max(1, Math.round(width));
    const imageHeight = Math.max(1, Math.round(height));

    let colors = ["#111111", "#eeeeee"];
    if (recipe.colors.length >= 2) {
        colors = recipe.colors;
    }
    const stops = colors.map((color, index) => ({ at: index / (colors.length - 1), rgb: hexToRgb(color) }));

    const scale = recipe.scale ?? 0.7;
    const warp = recipe.warp ?? 3;
    const gloss = recipe.gloss ?? 0.4;
    const veins = recipe.veins ?? 0;
    const streak = recipe.style === "streak";

    const fbm = makeFbm(seed * 977 + 13);
    const random = rng(seed + 1);
    const offsetX = random() * 50;
    const offsetY = random() * 50;
    const angle = (recipe.angle ?? 0) + (random() - 0.5) * 0.5;
    const cosAngle = Math.cos(angle);
    const sinAngle = Math.sin(angle);
    const shortSide = Math.min(imageWidth, imageHeight);

    const gridWidth = Math.ceil(imageWidth / 2) + 3;
    const gridHeight = Math.ceil(imageHeight / 2) + 3;
    const gridHeights = new Float32Array(gridWidth * gridHeight);
    const gridFolds = new Float32Array(gridWidth * gridHeight);
    const heights = new Float32Array(imageWidth * imageHeight);
    const folds = new Float32Array(imageWidth * imageHeight);
    const pixels = new Uint8ClampedArray(imageWidth * imageHeight * 4);
    let nextGridRow = 0;

    function sampleGridRow(gridY: number) {
        for (let gridX = 0; gridX < gridWidth; gridX++) {
            const u = ((gridX - 1) * 2 - imageWidth / 2) / shortSide;
            const v = ((gridY - 1) * 2 - imageHeight / 2) / shortSide;
            let x = (u * cosAngle - v * sinAngle) * scale;
            let y = (u * sinAngle + v * cosAngle) * scale;

            if (streak) {
                x *= 0.14;
                y *= 2.2;
            }

            x += offsetX;
            y += offsetY;

            const foldX = fbm(x, y, 3);
            const foldY = fbm(x + 5.2, y + 1.3, 3);
            const warpX = fbm(x + warp * foldX + 1.7, y + warp * foldY + 9.2, 3);
            const warpY = fbm(x + warp * foldX + 8.3, y + warp * foldY + 2.8, 3);

            gridHeights[gridY * gridWidth + gridX] = fbm(x + warp * warpX, y + warp * warpY, 4);
            gridFolds[gridY * gridWidth + gridX] = Math.sqrt(foldX * foldX + foldY * foldY);
        }
    }

    function catmullRom(before: number, from: number, to: number, after: number): number {
        return (-before + 9 * from + 9 * to - after) / 16;
    }

    function upsampleField() {
        const rowPass = new Float32Array(imageWidth * gridHeight);

        for (let gridY = 0; gridY < gridHeight; gridY++) {
            const rowStart = gridY * gridWidth;

            for (let x = 0; x < imageWidth; x++) {
                const column = (x >> 1) + 1;

                if (x & 1) {
                    rowPass[gridY * imageWidth + x] = catmullRom(
                        gridHeights[rowStart + column - 1],
                        gridHeights[rowStart + column],
                        gridHeights[rowStart + column + 1],
                        gridHeights[rowStart + column + 2],
                    );
                } else {
                    rowPass[gridY * imageWidth + x] = gridHeights[rowStart + column];
                }
            }
        }

        for (let y = 0; y < imageHeight; y++) {
            const row = (y >> 1) + 1;

            for (let x = 0; x < imageWidth; x++) {
                if (y & 1) {
                    heights[y * imageWidth + x] = catmullRom(
                        rowPass[(row - 1) * imageWidth + x],
                        rowPass[row * imageWidth + x],
                        rowPass[(row + 1) * imageWidth + x],
                        rowPass[(row + 2) * imageWidth + x],
                    );
                } else {
                    heights[y * imageWidth + x] = rowPass[row * imageWidth + x];
                }

                const column = (x >> 1) + 1;
                const here = gridFolds[row * gridWidth + column];

                let across = here;
                if (x & 1) {
                    across = (here + gridFolds[row * gridWidth + column + 1]) / 2;
                }

                let below = across;
                if (y & 1) {
                    below = gridFolds[(row + 1) * gridWidth + column];
                    if (x & 1) {
                        below = (gridFolds[(row + 1) * gridWidth + column] + gridFolds[(row + 1) * gridWidth + column + 1]) / 2;
                    }
                }

                folds[y * imageWidth + x] = (across + below) / 2;
            }
        }
    }

    function shadePixels() {
        const sample: number[] = [];
        const stride = Math.max(1, Math.floor(heights.length / 4096));

        for (let index = 0; index < heights.length; index += stride) {
            sample.push(heights[index]);
        }
        sample.sort((a, b) => a - b);

        const low = sample[Math.floor(sample.length * 0.02)];
        const high = sample[Math.floor(sample.length * 0.98)];
        const normalize = 1 / (high - low || 1);
        const lightX = -0.55;
        const lightY = -0.65;
        const lightZ = 0.52;
        const slopeScale = normalize * shortSide * 0.012;

        for (let y = 0; y < imageHeight; y++) {
            for (let x = 0; x < imageWidth; x++) {
                const index = y * imageWidth + x;
                const level = clamp01((heights[index] - low) * normalize);

                let stopIndex = 1;
                while (stopIndex < stops.length - 1 && stops[stopIndex].at < level) {
                    stopIndex++;
                }

                const fromStop = stops[stopIndex - 1];
                const toStop = stops[stopIndex];
                let blend = clamp01((level - fromStop.at) / (toStop.at - fromStop.at || 1));
                blend = blend * blend * (3 - 2 * blend);

                const right = x < imageWidth - 1 ? index + 1 : index;
                const left = x > 0 ? index - 1 : index;
                const down = y < imageHeight - 1 ? index + imageWidth : index;
                const up = y > 0 ? index - imageWidth : index;
                const slopeX = (heights[right] - heights[left]) * slopeScale;
                const slopeY = (heights[down] - heights[up]) * slopeScale;

                const facing = (-slopeX * lightX - slopeY * lightY + lightZ) / Math.sqrt(slopeX * slopeX + slopeY * slopeY + 1);
                const specular = Math.pow(Math.max(0, facing), 24) * gloss * 255;
                const silk = 1 + 0.035 * Math.sin(level * 150 + folds[index] * 24);
                const vein = veins * Math.max(0, 1 - Math.abs(folds[index] - 0.42) * 14) * 0.6;
                const light = (0.82 + 0.28 * facing) * silk * (1 - vein);

                pixels[index * 4] = (fromStop.rgb[0] + (toStop.rgb[0] - fromStop.rgb[0]) * blend) * light + specular;
                pixels[index * 4 + 1] = (fromStop.rgb[1] + (toStop.rgb[1] - fromStop.rgb[1]) * blend) * light + specular;
                pixels[index * 4 + 2] = (fromStop.rgb[2] + (toStop.rgb[2] - fromStop.rgb[2]) * blend) * light + specular;
                pixels[index * 4 + 3] = 255;
            }
        }
    }

    function step(rows: number): boolean {
        if (nextGridRow >= gridHeight) {
            return true;
        }

        const end = Math.min(gridHeight, nextGridRow + Math.max(1, rows));
        while (nextGridRow < end) {
            sampleGridRow(nextGridRow);
            nextGridRow++;
        }

        if (nextGridRow < gridHeight) {
            return false;
        }

        upsampleField();
        shadePixels();
        return true;
    }

    return { width: imageWidth, height: imageHeight, pixels, step };
}

// returns where a file sits in the fan, from -1 to 1, 0 for a single file
export function fanSlot(index: number, count: number): number {
    if (count <= 1) {
        return 0;
    }

    return (index / (count - 1)) * 2 - 1;
}

// returns the recipe behind a preset name, or the recipe itself
function recipeOf(art: ArtPreset | ArtRecipe): ArtRecipe {
    if (typeof art === "string") {
        return ART_PRESETS[art];
    }

    return art;
}

type PaintJob = { job: ArtJob; priority: number; done: (canvas: HTMLCanvasElement) => void };

const paintedArt = new Map<string, Promise<HTMLCanvasElement>>();
const paintQueue: PaintJob[] = [];
let painting = false;

// works through the paint queue for about 7 ms per frame, shared by every folder on the page
function runPaintQueue() {
    if (painting) {
        return;
    }
    painting = true;

    function tick() {
        const deadline = performance.now() + 7;

        while (paintQueue.length > 0 && performance.now() < deadline) {
            const current = paintQueue[0];

            if (current.job.step(4)) {
                paintQueue.shift();
                const canvas = document.createElement("canvas");
                canvas.width = current.job.width;
                canvas.height = current.job.height;
                const image = new ImageData(current.job.pixels as Uint8ClampedArray<ArrayBuffer>, canvas.width, canvas.height);
                canvas.getContext("2d")?.putImageData(image, 0, 0);
                current.done(canvas);
            }
        }

        if (paintQueue.length > 0) {
            requestAnimationFrame(tick);
        } else {
            painting = false;
        }
    }

    requestAnimationFrame(tick);
}

// returns the painted artwork, cached; lower priority paints first, never ahead of the running job
function paint(recipe: ArtRecipe, seed: number, width: number, height: number, priority: number): Promise<HTMLCanvasElement> {
    const key = JSON.stringify([recipe, seed, width, height]);
    const cached = paintedArt.get(key);
    if (cached) {
        return cached;
    }

    const painted = new Promise<HTMLCanvasElement>((done) => {
        let position = paintQueue.length;
        while (position > 1 && paintQueue[position - 1].priority > priority) {
            position--;
        }

        paintQueue.splice(position, 0, { job: createArtJob(width, height, recipe, seed), priority, done });
        runPaintQueue();
    });

    paintedArt.set(key, painted);
    return painted;
}

type ArtCanvasProps = {
    art: ArtPreset | ArtRecipe;
    seed: number;
    width: number;
    height: number;
    density: number;
    priority: number;
    className?: string;
};

// draws a painted artwork into a canvas and marks it ready once the paint arrived
function ArtCanvas({ art, seed, width, height, density, priority, className }: ArtCanvasProps) {
    const ref = React.useRef<HTMLCanvasElement>(null);
    const [readyKey, setReadyKey] = React.useState("");

    const recipeKey = JSON.stringify(recipeOf(art));
    const pixelWidth = Math.round(width * density);
    const pixelHeight = Math.round(height * density);
    const paintKey = recipeKey + "|" + seed + "|" + pixelWidth + "|" + pixelHeight;

    React.useEffect(() => {
        let live = true;

        paint(JSON.parse(recipeKey) as ArtRecipe, seed, pixelWidth, pixelHeight, priority).then((source) => {
            const canvas = ref.current;
            if (!live || !canvas) {
                return;
            }

            canvas.width = source.width;
            canvas.height = source.height;
            canvas.getContext("2d")?.drawImage(source, 0, 0);
            setReadyKey(paintKey);
        });

        return () => {
            live = false;
        };
    }, [recipeKey, paintKey, seed, pixelWidth, pixelHeight, priority]);

    return (
        <canvas
            ref={ref}
            aria-hidden="true"
            className={className}
            data-ready={readyKey === paintKey || undefined}
            style={{ width, height, maxWidth: "none" }}
        ></canvas>
    );
}

const W = 340;
const H = 272;
const HEADROOM = 54;
const FRONT_TOP = 74;
const FRONT_H = H - FRONT_TOP;
const SHEET_W = 272;
const SHEET_H = 184;

// returns the folder width whose full height matches the given height
export function folderWidthFor(height: number): number {
    return (height * W) / (H + HEADROOM);
}

const BACK_PATH =
    "M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z";
const FRONT_PATH =
    "M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 " +
    (FRONT_H - 22) +
    "A22 22 0 0 1 318 " +
    FRONT_H +
    "L22 " +
    FRONT_H +
    "A22 22 0 0 1 0 " +
    (FRONT_H - 22) +
    "Z";

const MAX_VISIBLE = 4;

const SAMPLE_FILES: FolderFile[] = [
    { name: "Cover — final", meta: "PNG · 4.8 MB", art: "ember" },
    { name: "Moodboard", meta: "24 images", art: "dusk" },
    { name: "Brief.pdf", meta: "PDF · 1.2 MB" },
];

type FolderEntry = { id: number; file: FolderFile };

// gives every file an id, its position in the list
function toEntries(files: FolderFile[]): FolderEntry[] {
    return files.map((file, index) => ({ id: index, file }));
}

// returns an id no entry uses yet
function nextEntryId(entries: FolderEntry[]): number {
    let highest = -1;

    for (const entry of entries) {
        highest = Math.max(highest, entry.id);
    }

    return highest + 1;
}


// copies the pixels of every canvas in a sheet into the same canvas of its clone
function copyCanvases(sheet: HTMLElement, copy: HTMLElement) {
    const sources = sheet.querySelectorAll("canvas");
    const targets = copy.querySelectorAll("canvas");

    for (let index = 0; index < sources.length; index++) {
        const source = sources[index];
        const target = targets[index];
        target.width = source.width;
        target.height = source.height;
        target.getContext("2d")?.drawImage(source, 0, 0);
    }
}

// returns the position that puts a flat desk copy over the centre of a sheet
function deskSpotOf(sheet: HTMLElement, scale: number): { x: number; y: number } {
    const box = sheet.getBoundingClientRect();

    return {
        x: box.left + box.width / 2 - (SHEET_W * scale) / 2,
        y: box.top + box.height / 2 - (SHEET_H * scale) / 2,
    };
}

// returns how far a sheet is turned in the fan, in degrees
function sheetAngle(sheet: HTMLElement): number {
    const matrix = new DOMMatrix(getComputedStyle(sheet).transform);
    return (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
}

// puts a flat copy of a sheet on the desk layer above the page, right over the sheet, with a hint underneath
function copyToDesk(sheet: HTMLElement, scale: number, hintText: string): HTMLElement {
    const clone = sheet.cloneNode(true) as HTMLElement;
    clone.removeAttribute("style");
    clone.removeAttribute("data-index");
    clone.classList.remove("gf-sheet--drop");
    clone.setAttribute("aria-hidden", "true");
    clone.tabIndex = -1;
    copyCanvases(sheet, clone);

    const hint = document.createElement("span");
    hint.className = "gf-desk-hint";
    hint.textContent = hintText;

    const item = document.createElement("div");
    item.className = "gf-desk-item";
    clone.append(hint);
    item.append(clone);
    document.body.appendChild(item);

    const spot = deskSpotOf(sheet, scale);
    gsap.set(item, { x: spot.x, y: spot.y, scale, transformOrigin: "0 0" });

    return item;
}

const PICTURE_SCALE = 2;

type SheetPlace = { x: number; y: number; width: number; height: number };

// returns where an element sits inside its sheet, in unscaled sheet pixels
function placeInSheet(sheetBox: DOMRect, element: HTMLElement): SheetPlace {
    const box = element.getBoundingClientRect();
    const unit = SHEET_W / sheetBox.width;

    return {
        x: (box.left - sheetBox.left) * unit,
        y: (box.top - sheetBox.top) * unit,
        width: box.width * unit,
        height: box.height * unit,
    };
}

// returns the paper fill of a sheet, the same colours as its css
function sheetFill(context: CanvasRenderingContext2D, sheet: HTMLElement): string | CanvasGradient {
    if (sheet.classList.contains("gf-sheet--art")) {
        return "#1E1E1E";
    }

    const gradient = context.createLinearGradient(0, 0, 0, SHEET_H);
    if (sheet.classList.contains("gf-sheet--dark")) {
        gradient.addColorStop(0, "#2C2C2C");
        gradient.addColorStop(1, "#1E1E1E");
        return gradient;
    }
    gradient.addColorStop(0, "#FFFDF9");
    gradient.addColorStop(1, "#F3F0E9");
    return gradient;
}

function paintLine(context: CanvasRenderingContext2D, sheetBox: DOMRect, line: HTMLElement) {
    const place = placeInSheet(sheetBox, line);
    context.fillStyle = getComputedStyle(line).backgroundColor;
    context.beginPath();
    context.roundRect(place.x, place.y, place.width, place.height, 3);
    context.fill();
}

function paintText(context: CanvasRenderingContext2D, sheetBox: DOMRect, text: HTMLElement) {
    const place = placeInSheet(sheetBox, text);
    const style = getComputedStyle(text);
    context.save();
    context.beginPath();
    context.rect(place.x, place.y, place.width, place.height);
    context.clip();
    context.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    context.fillStyle = style.color;
    context.textBaseline = "middle";
    context.fillText(text.textContent ?? "", place.x, place.y + place.height / 2);
    context.restore();
}

// paints a sheet's paper, art, lines and name row into a canvas for the paper crumple
function paintSheet(sheet: HTMLElement): HTMLCanvasElement {
    const picture = document.createElement("canvas");
    picture.width = SHEET_W * PICTURE_SCALE;
    picture.height = SHEET_H * PICTURE_SCALE;
    const context = picture.getContext("2d");
    if (!context) {
        return picture;
    }

    context.scale(PICTURE_SCALE, PICTURE_SCALE);
    context.beginPath();
    context.roundRect(0, 0, SHEET_W, SHEET_H, 16);
    context.clip();
    context.fillStyle = sheetFill(context, sheet);
    context.fillRect(0, 0, SHEET_W, SHEET_H);

    const art = sheet.querySelector<HTMLCanvasElement | HTMLImageElement>(".gf-sheet-art");
    if (art) {
        context.drawImage(art, 0, 0, SHEET_W, SHEET_H);
    }

    const sheetBox = sheet.getBoundingClientRect();
    for (const line of sheet.querySelectorAll<HTMLElement>(".gf-lines i")) {
        paintLine(context, sheetBox, line);
    }
    for (const text of sheet.querySelectorAll<HTMLElement>(".gf-sheet-name, .gf-sheet-meta")) {
        paintText(context, sheetBox, text);
    }

    return picture;
}

// crumples a desk copy into a paper ball and fades it out, or only shrinks and fades the copy with reduced motion or without webgl
function crumpleAway(item: HTMLElement, copies: Set<() => void>) {
    const sheet = item.querySelector<HTMLElement>(".gf-sheet");
    let ball: HTMLCanvasElement | null = null;
    let stopCrumple: (() => void) | null = null;

    function finish() {
        stopCrumple?.();
        item.remove();
        copies.delete(finish);
    }

    function shrinkAway() {
        stopCrumple?.();
        stopCrumple = null;
        item.style.visibility = "";
        const scale = Number(gsap.getProperty(item, "scale"));
        gsap.to(item, { autoAlpha: 0, scale: scale * 0.85, duration: 0.35, ease: "power2.in", onComplete: finish });
    }

    function hideCopy() {
        item.style.visibility = "hidden";
    }

    function dropBall() {
        if (!ball) {
            return;
        }
        const fall = window.innerHeight - ball.getBoundingClientRect().top;
        gsap.to(ball, { y: fall, rotation: 40, duration: 0.6, ease: "power2.in", onComplete: finish });
    }

    copies.add(finish);
    item.style.pointerEvents = "none";

    if (!sheet || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        shrinkAway();
        return;
    }

    const picture = paintSheet(sheet);
    const box = sheet.getBoundingClientRect();

    import("@/components/paper-crumple")
        .then(({ crumplePaper }) => {
            if (!item.isConnected) {
                return;
            }
            const crumple = crumplePaper(picture, box, { onReady: hideCopy, onDone: dropBall, onError: shrinkAway });
            if (!crumple) {
                shrinkAway();
                return;
            }
            ball = crumple.canvas;
            stopCrumple = crumple.stop;
        })
        .catch(shrinkAway);
}

type Point = [number, number];

const FOLD_MID = SHEET_H / 2;
const FOLD_FLAP_X = SHEET_W - FOLD_MID;
const FOLD_TAIL = 52;
const FOLD_NOSE: Point = [SHEET_W, FOLD_MID];

function polygonOf(points: Point[]): string {
    const corners = points.map((point) => point[0] + "px " + point[1] + "px");
    return "polygon(" + corners.join(", ") + ")";
}

function mirrored(points: Point[]): Point[] {
    return points.map((point) => [SHEET_W - point[0], point[1]]);
}

function planeLayer(): HTMLElement {
    const layer = document.createElement("div");
    layer.className = "gf-plane-layer";
    return layer;
}

// one cut-out piece of the sheet: the sheet picture on the front, plain paper on the back
function planePiece(picture: string, paper: string, points: Point[], shade = 0): HTMLElement {
    const front = planeLayer();
    front.classList.add("gf-plane-front");
    front.style.backgroundImage = "url(" + picture + ")";
    front.style.clipPath = polygonOf(points);

    const back = planeLayer();
    back.classList.add("gf-plane-back");
    back.style.background = "linear-gradient(135deg, " + paper + ", color-mix(in oklch, " + paper + ", black " + (shade + 6) + "%))";
    back.style.clipPath = polygonOf(mirrored(points));

    const piece = planeLayer();
    piece.append(front, back);
    return piece;
}

// turns a layer around the crease from one point to another by its --fold angle, lifted a little so flat layers don't flicker
function foldAround(layer: HTMLElement, from: Point, to: Point, lift: number) {
    layer.style.setProperty("--fold", "0deg");
    layer.style.setProperty("--light", "1");
    layer.style.transformOrigin = from[0] + "px " + from[1] + "px";
    layer.style.transform = "rotate3d(" + (to[0] - from[0]) + ", " + (to[1] - from[1]) + ", 0, var(--fold, 0deg)) translateZ(" + lift + "px)";
}

function paperOf(sheet: HTMLElement): string {
    if (sheet.classList.contains("gf-sheet--dark") || sheet.classList.contains("gf-sheet--art")) {
        return "#262626";
    }
    return "#F3F0E9";
}

type PaperPlane = {
    root: HTMLElement;
    flapTop: HTMLElement;
    flapBottom: HTMLElement;
    bottomHalf: HTMLElement;
    wingTop: HTMLElement;
    wingBottom: HTMLElement;
};

// cuts a sheet picture into the pieces of a paper plane with the nose on the right: two corner flaps, two wings and the keel, each on its own crease
function buildPlane(picture: string, paper: string): PaperPlane {
    const flapTop = planePiece(picture, paper, [[FOLD_FLAP_X, 0], [SHEET_W, 0], FOLD_NOSE]);
    foldAround(flapTop, [FOLD_FLAP_X, 0], FOLD_NOSE, -0.5);

    const wingTop = planeLayer();
    wingTop.append(planePiece(picture, paper, [[0, 0], [FOLD_FLAP_X, 0], FOLD_NOSE, [0, FOLD_TAIL]], 2), flapTop);
    foldAround(wingTop, FOLD_NOSE, [0, FOLD_TAIL], 0);

    const topHalf = planeLayer();
    topHalf.append(planePiece(picture, paper, [[0, FOLD_TAIL], FOLD_NOSE, [0, FOLD_MID]]), wingTop);

    const flapBottom = planePiece(picture, paper, [[FOLD_FLAP_X, SHEET_H], [SHEET_W, SHEET_H], FOLD_NOSE]);
    foldAround(flapBottom, [FOLD_FLAP_X, SHEET_H], FOLD_NOSE, -0.5);

    const wingBottom = planeLayer();
    wingBottom.append(planePiece(picture, paper, [[0, SHEET_H], [FOLD_FLAP_X, SHEET_H], FOLD_NOSE, [0, SHEET_H - FOLD_TAIL]], 12), flapBottom);
    foldAround(wingBottom, FOLD_NOSE, [0, SHEET_H - FOLD_TAIL], 0);

    const bottomHalf = planeLayer();
    bottomHalf.append(planePiece(picture, paper, [[0, FOLD_MID], FOLD_NOSE, [0, SHEET_H - FOLD_TAIL]], 16), wingBottom);
    foldAround(bottomHalf, [0, FOLD_MID], FOLD_NOSE, 0.5);

    const root = planeLayer();
    root.classList.add("gf-plane");
    root.append(topHalf, bottomHalf);

    return { root, flapTop, flapBottom, bottomHalf, wingTop, wingBottom };
}

// returns a copy of a canvas flipped left to right
function mirroredCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = source.width;
    canvas.height = source.height;
    const context = canvas.getContext("2d");
    if (!context) {
        return source;
    }

    context.translate(source.width, 0);
    context.scale(-1, 1);
    context.drawImage(source, 0, 0);
    return canvas;
}

type Point2D = { x: number; y: number };

// returns the box around all glass folders on the page, or a band across the middle of the window when there are none
function foldersBox(): DOMRect {
    const folders = document.querySelectorAll<HTMLElement>(".gf-root");
    if (folders.length === 0) {
        return new DOMRect(window.innerWidth * 0.25, window.innerHeight * 0.3, window.innerWidth * 0.5, window.innerHeight * 0.4);
    }

    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const folder of folders) {
        const box = folder.getBoundingClientRect();
        left = Math.min(left, box.left);
        top = Math.min(top, box.top);
        right = Math.max(right, box.right);
        bottom = Math.max(bottom, box.bottom);
    }

    return new DOMRect(left, top, right - left, bottom - top);
}

type PlaneLoop = { points: Point2D[]; turnStartX: number; frontY: number; backY: number; apex: number };

// returns a paper plane's loop: to the left in front of the folders, around a round turn left of them, then back behind them and out at the right edge
function loopPath(x: number, y: number, scale: number): PlaneLoop {
    const folders = foldersBox();
    const halfW = SHEET_W / 2;
    const halfH = SHEET_H / 2;
    const turnX = Math.max(halfW * scale + 16, folders.left - halfW * scale - 60);
    const frontY = folders.bottom - folders.height * 0.2;
    const backY = folders.top + folders.height * 0.25;
    const radius = (frontY - backY) / 2;
    const middleY = backY + radius;
    const diagonal = radius * Math.SQRT1_2;
    const centers = [
        { x: x + halfW, y: y + halfH },
        { x: (x + halfW + turnX + radius) / 2, y: frontY },
        { x: turnX + radius, y: frontY },
        { x: turnX + radius - diagonal, y: middleY + diagonal },
        { x: turnX, y: middleY },
        { x: turnX + radius - diagonal, y: middleY - diagonal },
        { x: turnX + radius, y: backY },
        { x: folders.left + folders.width / 2, y: backY + window.innerHeight * 0.02 },
        { x: window.innerWidth + SHEET_W + 100, y: backY + window.innerHeight * 0.05 },
    ];

    const points = centers.map((center) => ({ x: center.x - halfW, y: center.y - halfH }));

    return {
        points,
        turnStartX: turnX + radius - halfW,
        frontY: frontY - halfH,
        backY: backY - halfH,
        apex: lengthShare(points, 4),
    };
}

// returns how far along the line through the points the point at the given index sits, from 0 to 1
function lengthShare(points: Point2D[], index: number): number {
    let total = 0;
    let before = 0;
    for (let i = 1; i < points.length; i++) {
        total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
        if (i === index) {
            before = total;
        }
    }

    return before / total;
}

type LoopSteering = {
    item: HTMLElement;
    yaw: HTMLElement;
    scale: number;
    loop: PlaneLoop;
    last: Point2D;
    turned: number;
    behind: boolean;
    onBehind: () => void;
};

// turns the plane around as it climbs through the turn, tips its nose with the way it moves, shrinks it on the way back and sends it behind the folders once it heads right
function steerThroughLoop(steering: LoopSteering) {
    const x = Number(gsap.getProperty(steering.item, "x"));
    const y = Number(gsap.getProperty(steering.item, "y"));
    const dx = x - steering.last.x;
    const dy = y - steering.last.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.5) {
        return;
    }
    steering.last = { x, y };

    if (x <= steering.loop.turnStartX || steering.behind) {
        const climbed = (steering.loop.frontY - y) / (steering.loop.frontY - steering.loop.backY);
        steering.turned = Math.max(steering.turned, Math.min(1, Math.max(0, climbed)));
    }
    const yawAngle = steering.turned * 180;
    const pitch = (-dy / length) * 18;

    gsap.set(steering.yaw, { rotationY: yawAngle });
    gsap.set(steering.item, {
        rotation: pitch * Math.cos((yawAngle * Math.PI) / 180),
        scale: steering.scale * (1 - 0.3 * steering.turned),
    });

    if (!steering.behind && dx > 0) {
        steering.behind = true;
        steering.item.classList.add("gf-desk-item--behind");
        steering.onBehind();
    }
}

// folds a desk copy into a paper plane in three steps with its nose to the left, flies it left in front of the folders, turns it and flies it back behind them and out at the right edge; onBehind runs when it goes behind, done when it is gone, reduced motion only fades it
function flyAsPlane(item: HTMLElement, onBehind: () => void, done: () => void) {
    const sheet = item.querySelector<HTMLElement>(".gf-sheet");
    item.style.pointerEvents = "none";
    item.querySelector(".gf-desk-hint")?.remove();

    if (!sheet || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        onBehind();
        gsap.to(item, { autoAlpha: 0, duration: 0.3, onComplete: done });
        return;
    }

    gsap.registerPlugin(MotionPathPlugin);

    const plane = buildPlane(mirroredCanvas(paintSheet(sheet)).toDataURL(), paperOf(sheet));
    const mirror = planeLayer();
    mirror.style.transform = "scaleX(-1)";
    mirror.append(plane.root);
    const yaw = planeLayer();
    yaw.append(mirror);
    const shadow = document.createElement("div");
    shadow.className = "gf-plane-shadow";
    shadow.style.opacity = "0";
    item.append(shadow, yaw);
    item.classList.add("gf-desk-item--plane");
    sheet.style.visibility = "hidden";

    const scale = Number(gsap.getProperty(item, "scale"));
    const x = Number(gsap.getProperty(item, "x")) - (SHEET_W / 2) * (1 - scale);
    const y = Number(gsap.getProperty(item, "y")) - (SHEET_H / 2) * (1 - scale);
    gsap.set(item, { transformOrigin: "50% 50%", x, y });

    const loop = loopPath(x + 24, y, scale);
    const path = loop.points;
    const steering: LoopSteering = { item, yaw, scale, loop, last: path[0], turned: 0, behind: false, onBehind };

    const flight = gsap.timeline();
    flight.to(plane.flapTop, { "--fold": "-180deg", duration: 0.32, ease: "power2.inOut" });
    flight.to(plane.flapBottom, { "--fold": "180deg", duration: 0.32, ease: "power2.inOut" }, "<0.06");
    flight.to(plane.bottomHalf, { "--fold": "-180deg", "--light": 0.8, duration: 0.34, ease: "power2.inOut" });
    flight.to(plane.wingTop, { "--fold": "85deg", "--light": 0.9, duration: 0.3, ease: "power2.out" });
    flight.to(shadow, { opacity: 1, duration: 0.3, ease: "power2.out" }, "<");
    flight.to(plane.wingBottom, { "--fold": "85deg", "--light": 0.85, duration: 0.3, ease: "power2.out" }, "<");
    flight.to(plane.root, { "--tilt": "38deg", "--turn": "-24deg", duration: 0.3, ease: "power2.out" }, "<");
    flight.to(item, { x: path[0].x, rotation: 4, duration: 0.22, ease: "power1.out" });
    flight.call(() => glideThroughLoop(item, loop, () => steerThroughLoop(steering), done));
}

// flies the item along the loop in one go: it eases into the throw, slows down through the turn and speeds up on the way out, without ever stopping
function glideThroughLoop(item: HTMLElement, loop: PlaneLoop, onMove: () => void, done: () => void) {
    let slowed = false;
    let released = false;

    const glide = gsap.to(item, {
        motionPath: { path: loop.points, curviness: 1, fromCurrent: false },
        duration: 2.4,
        ease: "none",
        onUpdate: () => {
            onMove();
            const progress = glide.progress();
            if (!slowed && progress > loop.apex - 0.08) {
                slowed = true;
                gsap.to(glide, { timeScale: 0.45, duration: 0.3, ease: "sine.inOut" });
            }
            if (!released && progress > loop.apex + 0.03) {
                released = true;
                gsap.to(glide, { timeScale: 1.3, duration: 0.7, ease: "sine.in" });
            }
        },
        onComplete: done,
    });

    glide.timeScale(0.4);
    gsap.to(glide, { timeScale: 1, duration: 0.35, ease: "sine.out" });
}

type DropHit = { sheet: HTMLElement; file: FolderFile };

type DropTarget = {
    root: HTMLElement;
    takes: (dropped: FolderFile) => boolean;
    covers: (event: Event) => boolean;
    sheetAt: (event: Event, dropped: FolderFile) => DropHit | null;
    welcome: () => void;
    release: () => void;
    drop: (dropped: FolderFile, target: FolderFile) => void;
};

const DeskContext = React.createContext<Set<DropTarget> | null>(null);

// lets files dragged out of one glass folder be dropped onto the files of another folder inside it
export function GlassDesk({ children }: { children: React.ReactNode }) {
    const [targets] = React.useState(() => new Set<DropTarget>());

    return (
        <DeskContext.Provider value={targets}>
            {children}
            <span className="gf-desk-bin" aria-hidden="true"></span>
            <span className="gf-desk-share" aria-hidden="true"></span>
        </DeskContext.Provider>
    );
}

type DeskCardProps = {
    label: string;
    title: string;
    closeLabel: string;
    onClose: () => void;
    children: React.ReactNode;
};

// the content of a desk toast for actions that need more than a drag, closes on the x, Escape or a click outside the toast and its popups
export function DeskCard({ label, title, closeLabel, onClose, children }: DeskCardProps) {
    const cardRef = React.useRef<HTMLDivElement>(null);
    const pressedInsideRef = React.useRef(false);
    const closeRef = React.useRef(onClose);

    React.useEffect(() => {
        closeRef.current = onClose;
    });

    React.useEffect(() => {
        function onKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                closeRef.current();
            }
        }

        function onDown(event: PointerEvent) {
            const toast = cardRef.current?.closest("[data-sonner-toast]");
            const onToast = toast?.contains(event.target as Node) ?? false;
            const inside = pressedInsideRef.current || onToast;
            pressedInsideRef.current = false;
            if (!inside) {
                closeRef.current();
            }
        }

        document.addEventListener("keydown", onKey);
        window.addEventListener("pointerdown", onDown);

        return () => {
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("pointerdown", onDown);
        };
    }, []);

    return (
        <div
            ref={cardRef}
            className="flex min-w-0 flex-1 flex-col"
            role="dialog"
            aria-label={title}
            onPointerDown={() => {
                pressedInsideRef.current = true;
            }}
        >
            <div className="gf-desk-card-head">
                <span className="gf-desk-card-title">{label + " " + title}</span>
                <button type="button" className="gf-desk-card-close" aria-label={closeLabel} onClick={onClose}>
                    <X></X>
                </button>
            </div>
            {children}
        </div>
    );
}

type SheetDragSetup = {
    front: HTMLElement;
    scale: number;
    file: FolderFile;
    copies: Set<() => void>;
    targets: Set<DropTarget> | null;
    onOpen: () => void;
    hintText: string;
    canDelete: boolean;
    onDelete: () => void;
    canShare: boolean;
    onShare: (respawn: () => void) => void;
};

// lets a sheet be pulled straight up out of the pocket; once clear of the glass a desk copy takes over the drag and lands on a drop target, back in its folder, or lies on the desk until clicked open
// ends a sheet's slide-in right away, because gsap freezes a sheet that is still sliding when its drag is set up
function finishSlideIn(sheet: HTMLElement) {
    for (const animation of sheet.getAnimations()) {
        if (animation instanceof CSSTransition && animation.transitionProperty === "translate") {
            animation.finish();
        }
    }
}

function makeSheetDraggable(sheet: HTMLElement, { front, scale, file, copies, targets, onOpen, hintText, canDelete, onDelete, canShare, onShare }: SheetDragSetup) {
    const bin = document.querySelector<HTMLElement>(".gf-desk-bin");
    const share = document.querySelector<HTMLElement>(".gf-desk-share");
    const startLeft = sheet.offsetLeft;
    const startTop = sheet.offsetTop;
    const ownRoot = sheet.closest<HTMLElement>(".gf-root");
    let copy: HTMLElement | null = null;
    let copyDrag: Draggable | null = null;
    let hovered: DropTarget | null = null;
    let target: DropHit | null = null;
    let laidSpot: { x: number; y: number } | null = null;
    let cancelled = false;

    function isClearOfGlass(): boolean {
        return sheet.getBoundingClientRect().bottom <= front.getBoundingClientRect().top;
    }

    function holdLeft(): number {
        return startLeft;
    }

    function holdBelowStart(top: number): number {
        return Math.min(top, startTop);
    }

    function springBack() {
        gsap.to(sheet, {
            left: startLeft,
            top: startTop,
            duration: 0.6,
            ease: "back.out(1.4)",
            onComplete: () => {
                gsap.set(sheet, { clearProps: "left,top" });
            },
        });
    }

    function removeCopy() {
        copyDrag?.kill();
        copyDrag = null;
        copy?.remove();
        copy = null;
        laidSpot = null;
        sheet.style.visibility = "";
        copies.delete(removeCopy);
    }

    function markTarget(next: DropHit | null) {
        if (target && target.sheet !== next?.sheet) {
            delete target.sheet.dataset.dropTarget;
        }

        target = next;
        if (next) {
            next.sheet.dataset.dropTarget = "";
        }
    }

    function targetUnder(event: Event): DropTarget | null {
        if (!targets) {
            return null;
        }

        for (const candidate of targets) {
            if (candidate.root !== ownRoot && candidate.takes(file) && candidate.covers(event)) {
                return candidate;
            }
        }

        return null;
    }

    function homeTarget(): DropTarget | null {
        if (!targets) {
            return null;
        }

        for (const candidate of targets) {
            if (candidate.root === ownRoot) {
                return candidate;
            }
        }

        return null;
    }

    function trackDrop() {
        if (!copyDrag) {
            return;
        }

        const event = copyDrag.pointerEvent;
        if (canDelete && bin) {
            bin.dataset.shown = "";
            bin.toggleAttribute("data-over", isOverBin());
        }
        if (canShare && share) {
            share.dataset.shown = "";
            share.toggleAttribute("data-over", isOverShare());
        }

        const home = isOverOwnFolder() ? homeTarget() : null;
        const over = home ?? targetUnder(event);

        if (over !== hovered) {
            markTarget(null);
            hovered?.release();
            hovered = over;
            hovered?.welcome();
        }

        if (!hovered || hovered === home) {
            return;
        }

        markTarget(hovered.sheetAt(event, file));
    }

    function sinkInto(landing: HTMLElement, after: () => void) {
        if (!copy) {
            return;
        }

        const spot = deskSpotOf(landing, scale);
        gsap.to(copy, {
            x: spot.x,
            y: spot.y,
            scale: scale * 0.85,
            autoAlpha: 0,
            duration: 0.45,
            ease: "power2.in",
            onComplete: () => {
                removeCopy();
                after();
            },
        });
    }

    function cancelOnEscape(event: KeyboardEvent) {
        if (event.key !== "Escape") {
            return;
        }

        event.stopPropagation();
        cancelled = true;
        markTarget(null);
        hovered?.release();
        hovered = null;

        if (copyDrag?.isPressed) {
            copyDrag.endDrag(event);
            return;
        }
        if (sheetDrag.isPressed) {
            sheetDrag.endDrag(event);
        }
    }

    function listenForEscape() {
        window.addEventListener("keydown", cancelOnEscape, true);
    }

    function stopListeningForEscape() {
        window.removeEventListener("keydown", cancelOnEscape, true);
    }

    function isOverOwnFolder(): boolean {
        if (!ownRoot || !copyDrag) {
            return false;
        }
        return Draggable.hitTest(ownRoot, copyDrag.pointerEvent);
    }

    // the own folder wins over the bin, so a folder near the bottom-left corner can still take its file back
    function isOverBin(): boolean {
        if (!canDelete || !bin || !copyDrag || isOverOwnFolder()) {
            return false;
        }
        const fromLeft = copyDrag.pointerX - window.scrollX;
        const fromBottom = window.innerHeight - (copyDrag.pointerY - window.scrollY);
        return Math.hypot(fromLeft, fromBottom) < bin.offsetWidth / 2;
    }

    function isOverShare(): boolean {
        if (!canShare || !share || !copyDrag || isOverOwnFolder()) {
            return false;
        }
        const fromRight = window.innerWidth - (copyDrag.pointerX - window.scrollX);
        const fromBottom = window.innerHeight - (copyDrag.pointerY - window.scrollY);
        return Math.hypot(fromRight, fromBottom) < share.offsetWidth / 2;
    }


    function hideBin() {
        bin?.removeAttribute("data-shown");
        bin?.removeAttribute("data-over");
        share?.removeAttribute("data-shown");
        share?.removeAttribute("data-over");
    }

    function sendAway() {
        if (!copy) {
            return;
        }

        const item = copy;
        copyDrag?.kill();
        copyDrag = null;
        copy = null;
        laidSpot = null;
        copies.delete(removeCopy);
        copies.add(finish);

        function finish() {
            gsap.killTweensOf(item);
            item.remove();
            copies.delete(finish);
        }

        function respawn() {
            sheet.style.visibility = "";
            sheet.classList.add("gf-sheet--drop");
            sheet.addEventListener("animationend", () => sheet.classList.remove("gf-sheet--drop"), { once: true });
        }

        flyAsPlane(item, () => onShare(respawn), finish);
    }

    function throwAway() {
        if (!copy) {
            return;
        }

        const item = copy;
        copyDrag?.kill();
        copyDrag = null;
        copy = null;
        laidSpot = null;
        copies.delete(removeCopy);
        flushSync(onDelete);
        sheet.style.visibility = "";
        crumpleAway(item, copies);
    }

    function layDown() {
        if (!copy) {
            return;
        }
        laidSpot = { x: Number(gsap.getProperty(copy, "x")), y: Number(gsap.getProperty(copy, "y")) };
        copy.dataset.laid = "";
    }

    function backToLaidSpot() {
        if (!copy || !laidSpot) {
            flyBack();
            return;
        }
        gsap.to(copy, { x: laidSpot.x, y: laidSpot.y, duration: 0.4, ease: "power3.out", onComplete: layDown });
    }

    function releaseCopy() {
        stopListeningForEscape();
        const wasCancelled = cancelled;
        cancelled = false;
        const landingFolder = hovered;
        const landing = target;
        markTarget(null);
        hovered = null;
        const intoBin = !wasCancelled && isOverBin();
        const intoShare = !wasCancelled && isOverShare();
        hideBin();

        if (wasCancelled) {
            backToLaidSpot();
            return;
        }

        if (intoBin) {
            landingFolder?.release();
            throwAway();
            return;
        }

        if (intoShare) {
            landingFolder?.release();
            sendAway();
            return;
        }

        if (landingFolder && landing) {
            landingFolder.drop(file, landing.file);
            sinkInto(landing.sheet, landingFolder.release);
            return;
        }

        if (landingFolder && landingFolder.root === ownRoot) {
            slotHome(landingFolder.release);
            return;
        }

        landingFolder?.release();
        if (isOverOwnFolder()) {
            flyBack();
            return;
        }
        layDown();
    }

    // flies the copy to just above its gap in the open folder, then hands back to the real sheet, which slides down into the pocket behind the glass
    function slotHome(after: () => void) {
        if (!copy) {
            after();
            return;
        }

        if (!sheet.isConnected) {
            gsap.to(copy, { autoAlpha: 0, duration: 0.2, onComplete: removeCopy });
            after();
            return;
        }

        const spot = deskSpotOf(sheet, scale);
        const clearTop = front.getBoundingClientRect().top - SHEET_H * scale - 12;
        const above = Math.min(spot.y, clearTop);
        const shiftX = (SHEET_W / 2) * (1 - scale);
        const shiftY = (SHEET_H / 2) * (1 - scale);

        // turn around the middle so the copy can match the sheet's fan angle without drifting
        gsap.set(copy, {
            transformOrigin: "50% 50%",
            x: Number(gsap.getProperty(copy, "x")) - shiftX,
            y: Number(gsap.getProperty(copy, "y")) - shiftY,
        });
        gsap.to(copy, {
            x: spot.x - shiftX,
            y: above - shiftY,
            rotation: sheetAngle(sheet),
            duration: 0.35,
            ease: "power3.out",
            onComplete: () => {
                gsap.set(sheet, { top: startTop + (above - spot.y) / scale });
                removeCopy();
                gsap.to(sheet, {
                    top: startTop,
                    duration: 0.45,
                    ease: "power2.inOut",
                    onComplete: () => {
                        gsap.set(sheet, { clearProps: "top" });
                        gsap.delayedCall(0.25, after);
                    },
                });
            },
        });
    }

    function pickUp() {
        if (!copy) {
            return;
        }
        listenForEscape();
        delete copy.dataset.laid;
        document.body.appendChild(copy);
    }

    function openLaid() {
        if (!laidSpot) {
            releaseCopy();
            return;
        }
        if (!copy) {
            return;
        }
        stopListeningForEscape();
        copy.dataset.laid = "";
        onOpen();
    }

    function flyBack() {
        if (!copy) {
            return;
        }

        if (!sheet.isConnected) {
            gsap.to(copy, { autoAlpha: 0, duration: 0.2, onComplete: removeCopy });
            return;
        }

        const spot = deskSpotOf(sheet, scale);
        gsap.to(copy, { x: spot.x, y: spot.y, duration: 0.5, ease: "power3.out", onComplete: removeCopy });
    }

    function handOver(event: Event) {
        copy = copyToDesk(sheet, scale, hintText);
        sheet.style.visibility = "hidden";

        const root = sheet.closest<HTMLElement>(".gf-root");
        root?.style.setProperty("--gf-px", "0");
        root?.style.setProperty("--gf-py", "0");
        copies.add(removeCopy);

        copyDrag = Draggable.create(copy, {
            type: "x,y",
            zIndexBoost: false,
            onPress: pickUp,
            onClick: openLaid,
            onDrag: trackDrop,
            onDragEnd: releaseCopy,
        })[0];
        copyDrag.startDrag(event);
    }

    const sheetDrag = Draggable.create(sheet, {
        type: "top,left",
        zIndexBoost: false,
        liveSnap: { left: holdLeft, top: holdBelowStart },
        onPress() {
            gsap.killTweensOf(sheet);
            listenForEscape();
        },
        onRelease() {
            if (!copy) {
                stopListeningForEscape();
            }
        },
        onDrag() {
            if (copy || !isClearOfGlass()) {
                return;
            }
            handOver(sheetDrag.pointerEvent);
            sheetDrag.endDrag(sheetDrag.pointerEvent);
        },
        onDragEnd() {
            if (copy) {
                gsap.set(sheet, { clearProps: "left,top" });
                return;
            }
            springBack();
        },
    })[0];
}

type BackArtProps = { image?: string | StaticImageData; art: FolderArt; seed: number; density: number };

// fills the back panel with the own image, the generated art, or nothing
function BackArt({ image, art, seed, density }: BackArtProps) {
    if (image) {
        return <Image className="gf-art" src={image} alt="" width={W + 24} height={H + 24} draggable={false}></Image>;
    }

    if (art === "none") {
        return null;
    }

    return <ArtCanvas className="gf-art" art={art} seed={seed} width={W + 24} height={H + 24} density={density} priority={0}></ArtCanvas>;
}

type SheetFaceProps = { file: FolderFile; density: number };

// fills a sheet with the file's image, its generated art, or paper lines, plus its name row
function SheetFace({ file, density }: SheetFaceProps) {
    let face = (
        <span className="gf-lines" aria-hidden="true">
            <i style={{ width: "86%" }}></i>
            <i style={{ width: "92%" }}></i>
            <i style={{ width: "64%" }}></i>
            <i style={{ width: "88%" }}></i>
            <i style={{ width: "42%" }}></i>
        </span>
    );

    if (file.art) {
        face = (
            <ArtCanvas
                className="gf-sheet-art"
                art={file.art}
                seed={hashString(file.name) % 997}
                width={SHEET_W}
                height={SHEET_H}
                density={Math.min(density, 1.25)}
                priority={1}
            ></ArtCanvas>
        );
    }

    if (file.image) {
        face = <img className="gf-sheet-art" src={file.image} alt="" width={SHEET_W} height={SHEET_H} draggable={false}></img>;
    }

    return (
        <>
            {face}
            <span className="gf-sheet-head">
                <span className="gf-sheet-name">{file.name}</span>
                {file.meta && (
                    <span className="gf-sheet-meta">
                        {file.meta}
                        {file.was && <s className="gf-sheet-was">{file.was}</s>}
                    </span>
                )}
            </span>
        </>
    );
}

// returns how many art pixels to paint per stage unit, from the screen's pixel ratio and the object's scale
function artDensity(scale: number): number {
    let pixelRatio = 1;
    if (typeof window !== "undefined") {
        pixelRatio = window.devicePixelRatio || 1;
    }
    return Math.min(1.5, Math.max(1, pixelRatio)) * scale;
}

// writes the pointer position over an element into --gf-px and --gf-py, from -1 to 1, once per frame
function usePointerTilt(ref: React.RefObject<HTMLElement | null>) {
    React.useEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }

        let frame = 0;
        let pointerX = 0;
        let pointerY = 0;

        function write() {
            frame = 0;
            element?.style.setProperty("--gf-px", pointerX.toFixed(3));
            element?.style.setProperty("--gf-py", pointerY.toFixed(3));
        }

        function move(event: PointerEvent) {
            if (event.pointerType === "touch" || !element) {
                return;
            }
            const box = element.getBoundingClientRect();
            pointerX = ((event.clientX - box.left) / box.width) * 2 - 1;
            pointerY = ((event.clientY - box.top) / box.height) * 2 - 1;
            if (!frame) {
                frame = requestAnimationFrame(write);
            }
        }

        function leave() {
            pointerX = 0;
            pointerY = 0;
            if (!frame) {
                frame = requestAnimationFrame(write);
            }
        }

        element.addEventListener("pointermove", move);
        element.addEventListener("pointerleave", leave);

        return () => {
            element.removeEventListener("pointermove", move);
            element.removeEventListener("pointerleave", leave);
            cancelAnimationFrame(frame);
        };
    }, [ref]);
}

// a glass folder: art on the back panel, files in the pocket, a frosted front panel that opens on a hinge
export default function GlassFolder({
    label = "My Files",
    meta,
    art = "aurora",
    seed = 3,
    image,
    files: filesProp = SAMPLE_FILES,
    action = "add",
    onAdd,
    onFilesChange,
    onCreate,
    createPlaceholder,
    createLabel,
    menu = [],
    labelPlacement = "bottom-left",
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    onFileSelect,
    acceptsDrop,
    onDrop,
    canDelete,
    onDelete,
    canShare,
    onShare,
    width = 340,
    appear = true,
    appearDelay = 0,
    className,
    style,
}: GlassFolderProps) {
    const uid = React.useId().replace(/:/g, "");
    const rootRef = React.useRef<HTMLDivElement>(null);
    const filesRef = React.useRef<HTMLDivElement>(null);
    const hitRef = React.useRef<HTMLButtonElement>(null);
    const frontRef = React.useRef<HTMLDivElement>(null);
    const copiesRef = React.useRef(new Set<() => void>());
    const targets = React.useContext(DeskContext);
    const { t } = useTranslation("dashboard");
    const openedByDragRef = React.useRef(false);
    const composerRef = React.useRef<HTMLFormElement>(null);
    const fieldRef = React.useRef<HTMLInputElement>(null);
    const [composing, setComposing] = React.useState(false);
    const [draft, setDraft] = React.useState("");
    const [creating, setCreating] = React.useState(false);

    const [entries, setEntries] = React.useState<FolderEntry[]>(() => toEntries(filesProp));
    const filesKey = JSON.stringify(filesProp);
    const [syncedFilesKey, setSyncedFilesKey] = React.useState(filesKey);
    const [entered, setEntered] = React.useState(!appear);
    const [arriving, setArriving] = React.useState(false);

    if (filesKey !== syncedFilesKey) {
        setSyncedFilesKey(filesKey);
        if (entered && entries.length === 0 && filesProp.length > 0) {
            setArriving(true);
        }
        setEntries(toEntries(filesProp));
    }
    const [dropped, setDropped] = React.useState<number | null>(null);
    const [bump, setBump] = React.useState(0);

    const [openState, setOpenState] = React.useState(defaultOpen);
    const open = openProp ?? openState;
    const setOpen = React.useCallback(
        (next: boolean) => {
            if (openProp === undefined) {
                setOpenState(next);
            }
            onOpenChange?.(next);
        },
        [openProp, onOpenChange],
    );
    const [menuOpen, setMenuOpen] = React.useState(false);

    const scale = width / W;
    const density = artDensity(scale);

    React.useEffect(() => {
        if (!appear) {
            return;
        }

        const element = rootRef.current;
        if (!element || typeof IntersectionObserver === "undefined") {
            setEntered(true);
            return;
        }

        let timer = 0;
        const observer = new IntersectionObserver(
            (observed) => {
                if (!observed.some((entry) => entry.isIntersecting)) {
                    return;
                }
                observer.disconnect();
                timer = window.setTimeout(() => setEntered(true), appearDelay);
            },
            { threshold: 0.25 },
        );
        observer.observe(element);

        return () => {
            observer.disconnect();
            window.clearTimeout(timer);
        };
    }, [appear, appearDelay]);

    React.useEffect(() => {
        if (!arriving) {
            return;
        }

        let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => setArriving(false));
        });
        return () => cancelAnimationFrame(frame);
    }, [arriving]);

    usePointerTilt(rootRef);

    React.useEffect(() => {
        filesRef.current?.toggleAttribute("inert", !open);
    }, [open]);

    React.useEffect(() => {
        const copies = copiesRef.current;

        return () => {
            for (const removeCopy of copies) {
                removeCopy();
            }
        };
    }, []);

    const latestRef = React.useRef({ entries, open, setOpen, acceptsDrop, onDrop, onFileSelect, canDelete, onDelete, canShare, onShare });
    React.useEffect(() => {
        latestRef.current = { entries, open, setOpen, acceptsDrop, onDrop, onFileSelect, canDelete, onDelete, canShare, onShare };
    });

    React.useEffect(() => {
        const root = rootRef.current;
        if (!targets || !root) {
            return;
        }

        gsap.registerPlugin(Draggable);

        function sheets(): HTMLElement[] {
            return gsap.utils.toArray<HTMLElement>(".gf-sheet", root);
        }

        function accepts(dropped: FolderFile, file: FolderFile): boolean {
            const latest = latestRef.current;
            if (!latest.acceptsDrop || !latest.onDrop) {
                return false;
            }
            return latest.acceptsDrop(dropped, file);
        }

        function takes(dropped: FolderFile): boolean {
            const all = latestRef.current.entries;
            const visible = all.slice(Math.max(0, all.length - MAX_VISIBLE));

            for (const entry of visible) {
                if (accepts(dropped, entry.file)) {
                    return true;
                }
            }
            return false;
        }

        function covers(event: Event): boolean {
            if (Draggable.hitTest(root, event)) {
                return true;
            }

            for (const sheet of sheets()) {
                if (Draggable.hitTest(sheet, event)) {
                    return true;
                }
            }
            return false;
        }

        function sheetAt(event: Event, dropped: FolderFile): DropHit | null {
            const all = sheets();

            for (let index = all.length - 1; index >= 0; index--) {
                const sheet = all[index];
                if (!Draggable.hitTest(sheet, event)) {
                    continue;
                }

                const entry = latestRef.current.entries[Number(sheet.dataset.index)];
                if (entry && accepts(dropped, entry.file)) {
                    return { sheet, file: entry.file };
                }
                return null;
            }
            return null;
        }

        function welcome() {
            if (latestRef.current.open) {
                return;
            }
            openedByDragRef.current = true;
            latestRef.current.setOpen(true);
        }

        function release() {
            if (!openedByDragRef.current) {
                return;
            }
            openedByDragRef.current = false;
            latestRef.current.setOpen(false);
        }

        function drop(dropped: FolderFile, file: FolderFile) {
            latestRef.current.onDrop?.(dropped, file);
        }

        const target: DropTarget = { root, takes, covers, sheetAt, welcome, release, drop };
        targets.add(target);

        return () => {
            targets.delete(target);
        };
    }, [targets]);

    useGSAP(
        () => {
            const front = frontRef.current;
            if (!open || !front) {
                return;
            }

            gsap.registerPlugin(Draggable);

            const sheets = gsap.utils.toArray<HTMLElement>(".gf-sheet", rootRef.current);
            for (const sheet of sheets) {
                const index = Number(sheet.dataset.index);
                const file = entries[index].file;
                const onOpen = () => latestRef.current.onFileSelect?.(file, index);
                const hintText = t("folder.clickToOpen");
                const latest = latestRef.current;
                const canDelete = latest.onDelete !== undefined && latest.canDelete?.(file) !== false;
                const onDelete = () => latestRef.current.onDelete?.(file);
                const canShare = latest.canShare?.(file) === true;
                const onShare = (respawn: () => void) => {
                    const share = latestRef.current.onShare;
                    if (!share) {
                        respawn();
                        return;
                    }
                    share(file, respawn);
                };
                finishSlideIn(sheet);
                makeSheetDraggable(sheet, { front, scale, file, copies: copiesRef.current, targets, onOpen, hintText, canDelete, onDelete, canShare, onShare });
            }
        },
        { scope: rootRef, dependencies: [open, entries, scale, targets, t] },
    );

    React.useEffect(() => {
        if (!open || menuOpen) {
            return;
        }

        function onKey(event: KeyboardEvent) {
            if (event.key !== "Escape") {
                return;
            }
            setOpen(false);
            hitRef.current?.focus();
        }

        function onDown(event: PointerEvent) {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        }

        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown);

        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onDown);
        };
    }, [open, menuOpen, setOpen]);

    React.useEffect(() => {
        if (!composing) {
            return;
        }

        function onDown(event: PointerEvent) {
            if (!composerRef.current?.contains(event.target as Node)) {
                setComposing(false);
                setDraft("");
            }
        }

        document.addEventListener("pointerdown", onDown);

        return () => {
            document.removeEventListener("pointerdown", onDown);
        };
    }, [composing]);

    const files = entries.map((entry) => entry.file);

    function itemCount(amount: number): string {
        if (amount === 1) {
            return t("folder.items.one");
        }
        return t("folder.items.other", { count: amount });
    }

    function addFile() {
        const made = onAdd?.(files);
        const file = made || { name: t("folder.untitled", { number: files.length + 1 }), meta: t("folder.justNow") };
        const id = nextEntryId(entries);

        setEntries([...entries, { id, file }]);
        setDropped(id);
        setBump(bump + 1);
        onFilesChange?.([...files, file]);
    }

    function startComposing() {
        setComposing(true);
        fieldRef.current?.focus();
    }

    function stopComposing() {
        setComposing(false);
        setDraft("");
    }

    async function submitDraft(event: React.FormEvent) {
        event.preventDefault();
        if (!composing) {
            startComposing();
            return;
        }

        const text = draft.trim();
        if (!onCreate || text === "" || creating) {
            fieldRef.current?.focus();
            return;
        }

        setCreating(true);
        const done = await onCreate(text);
        setCreating(false);
        if (done) {
            stopComposing();
        }
    }

    function closeOnEscape(event: React.KeyboardEvent) {
        if (event.key !== "Escape") {
            return;
        }
        event.stopPropagation();
        stopComposing();
    }

    function toggleFromHit() {
        setMenuOpen(false);
        setOpen(!open);
    }

    let toggleLabel = t("folder.openFolder");
    if (open) {
        toggleLabel = t("folder.closeFolder");
    }
    const menuItems: FolderMenuItem[] = [{ label: toggleLabel, onSelect: () => setOpen(!open) }, ...menu];

    const start = Math.max(0, entries.length - MAX_VISIBLE);
    const visible = entries.slice(start);
    const count = entries.length;
    const metaLine = meta ?? itemCount(count);

    let hitLabel = t("folder.openLabel", { label, count: itemCount(count) });
    if (open) {
        hitLabel = t("folder.closeLabel", { label, count: itemCount(count) });
    }

    let rootClass = "gf-root";
    if (className) {
        rootClass = rootClass + " " + className;
    }

    let frontClass = "gf-front";
    if (bump) {
        frontClass = frontClass + " gf-front--bump";
    }

    return (
        <div
            ref={rootRef}
            className={rootClass}
            data-open={open || undefined}
            data-entered={entered || undefined}
            data-arriving={arriving || undefined}
            data-place={labelPlacement}
            data-composing={composing || undefined}
            style={{ width, height: (H + HEADROOM) * scale, ...style }}
        >
            <div className="gf-stage" style={{ transform: "translateY(" + HEADROOM * scale + "px) scale(" + scale + ")" }}>
                <div className="gf-tilt">
                    <div className="gf-shadow" aria-hidden="true"></div>

                    <div className="gf-back" style={{ clipPath: "path('" + BACK_PATH + "')" }} aria-hidden="true">
                        <BackArt image={image} art={art} seed={seed} density={density}></BackArt>
                        <div className="gf-back-sheen"></div>
                    </div>
                    <svg className="gf-rim gf-back-rim" viewBox={"0 0 " + W + " " + H} aria-hidden="true">
                        <path d={BACK_PATH}></path>
                    </svg>

                    <div ref={frontRef} key={bump} className={frontClass} style={{ clipPath: "path('" + FRONT_PATH + "')" }}>
                        <div className="gf-tint" aria-hidden="true"></div>
                        <div className="gf-spec" aria-hidden="true"></div>
                        <svg className="gf-rim gf-front-rim" viewBox={"0 0 " + W + " " + FRONT_H} aria-hidden="true">
                            <defs>
                                <linearGradient id={"gf-rim-" + uid} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0" stopColor="#FFFDF9" stopOpacity="0.95"></stop>
                                    <stop offset="0.35" stopColor="#FFFDF9" stopOpacity="0.35"></stop>
                                    <stop offset="1" stopColor="#FFFDF9" stopOpacity="0.12"></stop>
                                </linearGradient>
                            </defs>
                            <path d={FRONT_PATH} stroke={"url(#gf-rim-" + uid + ")"}></path>
                        </svg>
                        <button
                            ref={hitRef}
                            type="button"
                            className="gf-hit"
                            aria-expanded={open}
                            aria-label={hitLabel}
                            onClick={toggleFromHit}
                        ></button>
                        <div className="gf-label">
                            <span className="gf-title">{label}</span>
                            <span className="gf-meta" key={metaLine}>
                                {metaLine}
                            </span>
                        </div>
                    </div>

                    <div ref={filesRef} className="gf-files" role="list" aria-label={t("folder.contents", { label })}>
                        {visible.map((entry, position) => {
                            const file = entry.file;
                            const index = start + position;
                            const jitter = rng(hashString(file.name) + entry.id);

                            let sheetClass = "gf-sheet";
                            if (file.art || file.image) {
                                sheetClass = sheetClass + " gf-sheet--art";
                            }
                            if (file.tone === "dark") {
                                sheetClass = sheetClass + " gf-sheet--dark";
                            }
                            if (entry.id === dropped) {
                                sheetClass = sheetClass + " gf-sheet--drop";
                            }

                            const sheetStyle = {
                                "--gf-slot": fanSlot(position, visible.length),
                                "--gf-depth": visible.length - 1 - position,
                                "--gf-jx": ((jitter() - 0.5) * 10).toFixed(2) + "px",
                                "--gf-jr": ((jitter() - 0.5) * 3.2).toFixed(2) + "deg",
                                zIndex: position + 1,
                            } as React.CSSProperties;

                            let onAnimationEnd: (() => void) | undefined;
                            if (entry.id === dropped) {
                                onAnimationEnd = () => setDropped(null);
                            }

                            return (
                                <div key={entry.id} role="listitem" className="gf-sheet-slot">
                                    <button
                                        type="button"
                                        className={sheetClass}
                                        style={sheetStyle}
                                        data-index={index}
                                        onAnimationEnd={onAnimationEnd}
                                    >
                                        <SheetFace file={file} density={density}></SheetFace>
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {action === "add" && onCreate && (
                        <form ref={composerRef} className="gf-composer" data-open={composing || undefined} onSubmit={submitDraft} onKeyDown={closeOnEscape}>
                            <input
                                ref={fieldRef}
                                className="gf-composer-field"
                                value={draft}
                                placeholder={createPlaceholder}
                                aria-label={createPlaceholder}
                                tabIndex={composing ? 0 : -1}
                                disabled={creating}
                                onChange={(event) => setDraft(event.target.value)}
                            ></input>
                            <button
                                type="submit"
                                className="gf-key gf-key--add"
                                aria-label={composing ? createLabel : t("folder.addFile", { label })}
                                disabled={creating}
                            >
                                <svg className="gf-glyph gf-glyph--plus" viewBox="0 0 24 24" aria-hidden="true">
                                    <path className="gf-glyph-plus" d="M12 4.5v15M4.5 12h15"></path>
                                    <path className="gf-glyph-send" d="M12 19V5M5.5 11.5 12 5l6.5 6.5"></path>
                                </svg>
                            </button>
                        </form>
                    )}

                    {action === "add" && !onCreate && (
                        <button type="button" className="gf-key gf-key--add" aria-label={t("folder.addFile", { label })} onClick={addFile}>
                            <svg key={bump} className="gf-glyph gf-glyph--plus" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M12 4.5v15M4.5 12h15"></path>
                            </svg>
                        </button>
                    )}

                    {action === "more" && (
                        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
                            <DropdownTrigger
                                render={
                                    <button type="button" className="gf-key gf-key--more" aria-label={t("folder.moreOptions", { label })}>
                                        <svg className="gf-glyph gf-glyph--more" viewBox="0 0 30 12" aria-hidden="true">
                                            <rect x="1" y="1.5" width="8" height="9" rx="3.4"></rect>
                                            <rect x="11" y="1.5" width="8" height="9" rx="3.4"></rect>
                                            <rect x="21" y="1.5" width="8" height="9" rx="3.4"></rect>
                                        </svg>
                                    </button>
                                }
                            ></DropdownTrigger>
                            <DropdownContent align="end" className="w-44">
                                {menuItems.map((item, index) => (
                                    <MenuItem
                                        key={item.label + index}
                                        index={index}
                                        label={item.label}
                                        destructive={item.danger}
                                        onSelect={item.onSelect}
                                    ></MenuItem>
                                ))}
                            </DropdownContent>
                        </DropdownMenu>
                    )}
                </div>
            </div>
        </div>
    );
}
