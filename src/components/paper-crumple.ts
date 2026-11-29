// based on PaperCrumple from React Bits by David Haz (MIT + Commons Clause), trimmed to a one-shot crumple of a picture
import * as THREE from "three";

type Spring = { value: number; target: number; velocity: number };

type SheetMesh = { points: Float32Array; uvs: Float32Array; indices: number[]; count: number };

type Lighting = { value: number };

export type CrumpleHandlers = { onReady: () => void; onDone: () => void; onError: () => void };

export type Crumple = { canvas: HTMLCanvasElement; stop: () => void };

const MARGIN = 24;
const CRUMPLE_AMOUNT = 0.85;
const CRUMPLE_SECONDS = 0.55;
const FOLD_COUNT = 6;
const FOLD_SHARPNESS = 0.6;
const WRINKLE_DEPTH = 0.65;
const SEED = 7;
const GRID = 16;
const ROUGHNESS = 0.92;
const PAPER_TEXTURE = 0.08;
const LIGHT_INTENSITY = 1.8;
const LIGHT_ANGLE = -35;

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

// moves a critically damped spring one frame towards its target and returns whether it still moves
function advance(spring: Spring, dt: number, duration: number): boolean {
    const omega = 8 / Math.max(0.06, duration);
    const offset = spring.value - spring.target;
    const term = spring.velocity + omega * offset;
    const decay = Math.exp(-omega * dt);
    spring.value = spring.target + (offset + term * dt) * decay;
    spring.velocity = (spring.velocity - omega * term * dt) * decay;

    if (Math.abs(spring.value - spring.target) < 0.0001 && Math.abs(spring.velocity) < 0.001) {
        spring.value = spring.target;
        spring.velocity = 0;
        return false;
    }
    return true;
}

// returns a seeded random number generator, the same seed gives the same numbers
function randomSource(seed: number): () => number {
    let value = seed | 0;

    return () => {
        value |= 0;
        value = (value + 0x6d2b79f5) | 0;
        let n = Math.imul(value ^ (value >>> 15), 1 | value);
        n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
        return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
}

// builds a slightly jittered grid of triangles over a sheet one unit wide
function sheetMesh(aspect: number, random: () => number): SheetMesh {
    const columns = Math.max(8, Math.round(GRID / Math.max(1, aspect)));
    const rows = Math.max(8, Math.round(GRID * Math.min(1, aspect)));
    const count = (columns + 1) * (rows + 1);
    const points = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const indices: number[] = [];

    for (let row = 0; row <= rows; row++) {
        for (let col = 0; col <= columns; col++) {
            const index = row * (columns + 1) + col;
            let jitterU = 0;
            let jitterV = 0;
            if (col > 0 && col < columns) {
                jitterU = (random() - 0.5) * 0.5;
            }
            if (row > 0 && row < rows) {
                jitterV = (random() - 0.5) * 0.5;
            }
            const u = (col + jitterU) / columns;
            const v = (row + jitterV) / rows;
            points[index * 3] = u - 0.5;
            points[index * 3 + 1] = (v - 0.5) * aspect;
            uvs[index * 2] = u;
            uvs[index * 2 + 1] = v;

            if (col < columns && row < rows) {
                const a = index;
                const b = index + 1;
                const c = index + columns + 1;
                const d = c + 1;
                if (random() > 0.5) {
                    indices.push(a, b, d, a, d, c);
                } else {
                    indices.push(a, b, c, b, d, c);
                }
            }
        }
    }

    return { points, uvs, indices, count };
}

// simulates the sheet being squeezed into a ball and returns the point positions for each step
function createPaperPath(rest: Float32Array, triangles: number[], shortSide: number): Float32Array[] {
    const count = rest.length / 3;
    const points = Float64Array.from(rest);
    const previous = Float64Array.from(rest);
    const before = Float64Array.from(rest);
    const edges: number[] = [];
    const hinges: number[] = [];
    const adjacency = new Map<number, { a: number; b: number; opposite: number }>();
    const random = randomSource(SEED);
    const guides = Array.from({ length: FOLD_COUNT }, () => {
        const angle = random() * Math.PI * 2;
        return { x: Math.cos(angle), y: Math.sin(angle), phase: random() * Math.PI * 2, weight: random() * 0.6 + 0.4 };
    });

    for (let t = 0; t < triangles.length; t += 3) {
        for (let k = 0; k < 3; k++) {
            const a = triangles[t + k];
            const b = triangles[t + ((k + 1) % 3)];
            const opposite = triangles[t + ((k + 2) % 3)];
            const key = Math.min(a, b) * count + Math.max(a, b);
            const other = adjacency.get(key);

            if (!other) {
                adjacency.set(key, { a, b, opposite });
                const length = Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1]);
                edges.push(a * 3, b * 3, length);
                continue;
            }

            const c = other.opposite * 3;
            const d = opposite * 3;
            const length = Math.hypot(rest[c] - rest[d], rest[c + 1] - rest[d + 1]);
            const mx = (rest[c] + rest[d]) * 0.5;
            const my = (rest[c + 1] + rest[d + 1]) * 0.5;
            let weakness = 0;
            for (const guide of guides) {
                const distance = Math.abs(Math.sin(((mx * guide.x + my * guide.y) / shortSide) * 4 + guide.phase));
                weakness = Math.max(weakness, Math.exp(-distance * distance * 80) * guide.weight);
            }
            hinges.push(c, d, length, 0.12 + (1 - weakness) * 0.75);
        }
    }

    const spacing = Math.sqrt((shortSide * shortSide) / count);
    const thickness = shortSide * 0.008;
    const samples: Float32Array[] = [rest.slice()];
    const frameCount = 64;
    const stepsPerFrame = 3;
    const totalSteps = frameCount * stepsPerFrame;
    let initialRadius = 0;
    for (let i = 0; i < rest.length; i += 3) {
        initialRadius = Math.max(initialRadius, Math.hypot(rest[i] / 0.94, rest[i + 1] / 1.02));
    }
    initialRadius *= 1.02;

    function constrain(list: number[], stride: number, stiffness: number, reverse: boolean) {
        for (let n = 0; n < list.length; n += stride) {
            let edge = n;
            if (reverse) {
                edge = list.length - stride - n;
            }
            const a = list[edge];
            const b = list[edge + 1];
            const dx = points[b] - points[a];
            const dy = points[b + 1] - points[a + 1];
            const dz = points[b + 2] - points[a + 2];
            const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (length < 0.000001) {
                continue;
            }
            let weight = 1;
            if (stride === 4) {
                weight = list[edge + 3];
            }
            const amount = (1 - list[edge + 2] / length) * 0.5 * stiffness * weight;
            points[a] += dx * amount;
            points[b] -= dx * amount;
            points[a + 1] += dy * amount;
            points[b + 1] -= dy * amount;
            points[a + 2] += dz * amount;
            points[b + 2] -= dz * amount;
        }
    }

    function separateLayers() {
        const margin = thickness * 2;

        for (let t = 0; t < triangles.length; t += 3) {
            const a = triangles[t] * 3;
            const b = triangles[t + 1] * 3;
            const c = triangles[t + 2] * 3;
            const ax = points[a];
            const ay = points[a + 1];
            const az = points[a + 2];
            const bx = points[b] - ax;
            const by = points[b + 1] - ay;
            const bz = points[b + 2] - az;
            const cx = points[c] - ax;
            const cy = points[c + 1] - ay;
            const cz = points[c + 2] - az;
            let nx = by * cz - bz * cy;
            let ny = bz * cx - bx * cz;
            let nz = bx * cy - by * cx;
            const length = Math.hypot(nx, ny, nz);
            if (length < 0.0000001) {
                continue;
            }
            nx /= length;
            ny /= length;
            nz /= length;
            const normal = [nx, ny, nz];
            const minX = Math.min(ax, points[b], points[c]) - margin;
            const maxX = Math.max(ax, points[b], points[c]) + margin;
            const minY = Math.min(ay, points[b + 1], points[c + 1]) - margin;
            const maxY = Math.max(ay, points[b + 1], points[c + 1]) + margin;
            const minZ = Math.min(az, points[b + 2], points[c + 2]) - margin;
            const maxZ = Math.max(az, points[b + 2], points[c + 2]) + margin;
            const bb = bx * bx + by * by + bz * bz;
            const cc = cx * cx + cy * cy + cz * cz;
            const bc = bx * cx + by * cy + bz * cz;
            const determinant = bb * cc - bc * bc;
            if (determinant < 0.0000000001) {
                continue;
            }

            for (let p = 0; p < points.length; p += 3) {
                if (p === a || p === b || p === c) {
                    continue;
                }
                const outsideX = points[p] < minX || points[p] > maxX;
                const outsideY = points[p + 1] < minY || points[p + 1] > maxY;
                const outsideZ = points[p + 2] < minZ || points[p + 2] > maxZ;
                if (outsideX || outsideY || outsideZ) {
                    continue;
                }
                const rx = rest[p] - (rest[a] + rest[b] + rest[c]) / 3;
                const ry = rest[p + 1] - (rest[a + 1] + rest[b + 1] + rest[c + 1]) / 3;
                if (rx * rx + ry * ry < spacing * spacing * 6) {
                    continue;
                }
                const dx = points[p] - ax;
                const dy = points[p + 1] - ay;
                const dz = points[p + 2] - az;
                const distance = dx * nx + dy * ny + dz * nz;
                const previousDistance =
                    (before[p] - before[a]) * nx + (before[p + 1] - before[a + 1]) * ny + (before[p + 2] - before[a + 2]) * nz;
                let side = -1;
                if (previousDistance >= 0) {
                    side = 1;
                }
                if (distance * side >= thickness || Math.abs(distance) > margin) {
                    continue;
                }
                const pb = dx * bx + dy * by + dz * bz;
                const pc = dx * cx + dy * cy + dz * cz;
                const u = (cc * pb - bc * pc) / determinant;
                const v = (bb * pc - bc * pb) / determinant;
                if (u < 0 || v < 0 || u + v > 1) {
                    continue;
                }
                const w = 1 - u - v;
                const correction = (thickness * side - distance) / (1 + w * w + u * u + v * v);
                for (let axis = 0; axis < 3; axis++) {
                    const movement = normal[axis] * correction;
                    points[p + axis] += movement;
                    points[a + axis] -= movement * w;
                    points[b + axis] -= movement * u;
                    points[c + axis] -= movement * v;
                }
            }
        }
    }

    for (let step = 1; step <= totalSteps; step++) {
        const progress = step / totalSteps;
        const compression = progress * progress * (3 - 2 * progress);
        const radius = initialRadius * (1 - compression) + shortSide * (0.19 - WRINKLE_DEPTH * 0.025) * compression;
        before.set(points);

        for (let i = 0; i < points.length; i += 3) {
            const x = rest[i] / shortSide;
            const y = rest[i + 1] / shortSide;
            let buckle = 0;
            for (const guide of guides) {
                buckle += Math.sin((x * guide.x + y * guide.y) * 5 + guide.phase) * guide.weight;
            }
            for (let axis = 0; axis < 3; axis++) {
                const velocity = (points[i + axis] - previous[i + axis]) * 0.55;
                previous[i + axis] = points[i + axis];
                points[i + axis] += clamp(velocity, -spacing * 0.15, spacing * 0.15);
            }
            points[i + 2] += (buckle / FOLD_COUNT) * shortSide * 0.0007 * Math.sin(progress * Math.PI);
        }

        for (let pass = 0; pass < 18; pass++) {
            constrain(hinges, 4, 0.45 * (1 - FOLD_SHARPNESS * 0.4), pass % 2 === 0);
            for (let i = 0; i < points.length; i += 3) {
                const x = points[i] / 0.94;
                const y = points[i + 1] / 1.02;
                const z = points[i + 2] / 0.86;
                const distance = Math.hypot(x, y, z);
                if (distance > radius) {
                    const push = (1 - radius / distance) * 0.55;
                    points[i] -= points[i] * push;
                    points[i + 1] -= points[i + 1] * push;
                    points[i + 2] -= points[i + 2] * push;
                }
            }
            constrain(edges, 3, 1, pass % 2 !== 0);
            if (pass === 8 || pass === 17) {
                separateLayers();
            }
        }

        for (let h = 0; h < hinges.length; h += 4) {
            const a = hinges[h];
            const b = hinges[h + 1];
            const length = Math.hypot(points[a] - points[b], points[a + 1] - points[b + 1], points[a + 2] - points[b + 2]);
            if (length < hinges[h + 2] * 0.86) {
                hinges[h + 2] += (length - hinges[h + 2]) * 0.12;
            }
        }

        if (step % stepsPerFrame === 0) {
            samples.push(Float32Array.from(points));
        }
    }

    return samples;
}

// makes the grey noise texture that gives the paper its grain
function grainTexture(aspect: number, random: () => number): THREE.DataTexture {
    const data = new Uint8Array(128 * 128 * 4);
    for (let i = 0; i < data.length; i += 4) {
        const value = 100 + Math.floor(random() * 155);
        data[i] = value;
        data[i + 1] = value;
        data[i + 2] = value;
        data[i + 3] = 255;
    }

    const grain = new THREE.DataTexture(data, 128, 128);
    grain.wrapS = THREE.RepeatWrapping;
    grain.wrapT = THREE.RepeatWrapping;
    grain.repeat.set(5, 5 * aspect);
    grain.magFilter = THREE.LinearFilter;
    grain.minFilter = THREE.LinearFilter;
    grain.needsUpdate = true;
    return grain;
}

// makes the two-sided paper material: the picture shows unlit while flat and takes the light as it folds
function paperMaterial(map: THREE.Texture, grain: THREE.Texture, lighting: Lighting): THREE.MeshStandardMaterial {
    const material = new THREE.MeshStandardMaterial({
        map,
        side: THREE.DoubleSide,
        roughness: ROUGHNESS,
        metalness: 0,
        bumpMap: grain,
        bumpScale: PAPER_TEXTURE * 0.32,
        alphaTest: 0.04,
        alphaToCoverage: true,
    });

    material.onBeforeCompile = (shader) => {
        shader.uniforms.paperLighting = lighting;
        shader.fragmentShader = "uniform float paperLighting;\n" + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            "outgoingLight = mix(diffuseColor.rgb, outgoingLight, paperLighting);\n#include <opaque_fragment>",
        );
    };

    return material;
}

// crumples a picture of a sheet into a paper ball on a canvas laid over the box, returns null without webgl
export function crumplePaper(picture: HTMLCanvasElement, box: DOMRect, handlers: CrumpleHandlers): Crumple | null {
    const viewWidth = box.width + MARGIN * 2;
    const viewHeight = box.height + MARGIN * 2;
    const canvas = document.createElement("canvas");
    canvas.style.position = "fixed";
    canvas.style.left = box.left - MARGIN + "px";
    canvas.style.top = box.top - MARGIN + "px";
    canvas.style.width = viewWidth + "px";
    canvas.style.height = viewHeight + "px";
    canvas.style.zIndex = "30";
    canvas.style.pointerEvents = "none";
    canvas.style.filter = "drop-shadow(0 6px 10px var(--shadow-color))";

    let renderer: THREE.WebGLRenderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
        return null;
    }

    const aspect = box.height / box.width;
    const shortSide = Math.min(1, aspect);
    const random = randomSource(SEED);
    const mesh = sheetMesh(aspect, random);
    const samples = createPaperPath(mesh.points, mesh.indices, shortSide);
    const indices = mesh.indices;

    const positions = new Float32Array(mesh.count * 3);
    const renderPositions = new Float32Array(indices.length * 3);
    const renderNormals = new Float32Array(indices.length * 3);
    const renderUvs = new Float32Array(indices.length * 2);
    const faceNormals = new Float32Array(indices.length);
    const incidentFaces: number[][] = Array.from({ length: mesh.count }, () => []);
    for (let i = 0; i < indices.length; i++) {
        renderUvs[i * 2] = mesh.uvs[indices[i] * 2];
        renderUvs[i * 2 + 1] = mesh.uvs[indices[i] * 2 + 1];
        incidentFaces[indices[i]].push(Math.floor(i / 3) * 3);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(renderPositions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("normal", new THREE.BufferAttribute(renderNormals, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("uv", new THREE.BufferAttribute(renderUvs, 2));

    const texture = new THREE.CanvasTexture(picture);
    texture.colorSpace = THREE.SRGBColorSpace;
    const grain = grainTexture(aspect, random);
    const lighting: Lighting = { value: 0 };
    const material = paperMaterial(texture, grain, lighting);
    const paper = new THREE.Mesh(geometry, material);
    paper.scale.setScalar(box.width);

    const reach = Math.max(viewWidth, viewHeight);
    const angle = THREE.MathUtils.degToRad(LIGHT_ANGLE);
    const light = new THREE.DirectionalLight(0xfffaf0, LIGHT_INTENSITY);
    light.position.set(Math.sin(angle) * reach, Math.cos(angle) * reach, reach * 4);

    const scene = new THREE.Scene();
    scene.add(paper, light, new THREE.HemisphereLight(0xffffff, 0xa4a0b0, 1.35));

    const camera = new THREE.PerspectiveCamera(35, viewWidth / viewHeight, 0.1, 10000);
    camera.position.z = viewHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(viewWidth, viewHeight, false);

    const amount: Spring = { value: 0, target: 0, velocity: 0 };
    let frame = 0;
    let lastTime = 0;
    let stopped = false;

    function deform(fold: number) {
        const step = clamp(fold, 0, 1) * (samples.length - 1);
        const lower = Math.floor(step);
        const upper = Math.min(lower + 1, samples.length - 1);
        const mix = step - lower;
        const from = samples[lower];
        const to = samples[upper];
        for (let i = 0; i < positions.length; i++) {
            positions[i] = from[i] + (to[i] - from[i]) * mix;
        }

        for (let face = 0; face < indices.length; face += 3) {
            const a = indices[face] * 3;
            const b = indices[face + 1] * 3;
            const c = indices[face + 2] * 3;
            const bx = positions[b] - positions[a];
            const by = positions[b + 1] - positions[a + 1];
            const bz = positions[b + 2] - positions[a + 2];
            const cx = positions[c] - positions[a];
            const cy = positions[c + 1] - positions[a + 1];
            const cz = positions[c + 2] - positions[a + 2];
            const nx = by * cz - bz * cy;
            const ny = bz * cx - bx * cz;
            const nz = bx * cy - by * cx;
            const length = Math.hypot(nx, ny, nz) || 1;
            faceNormals[face] = nx / length;
            faceNormals[face + 1] = ny / length;
            faceNormals[face + 2] = nz / length;
        }

        for (let i = 0; i < indices.length; i++) {
            const source = indices[i] * 3;
            const face = Math.floor(i / 3) * 3;
            let nx = 0;
            let ny = 0;
            let nz = 0;
            for (const neighbor of incidentFaces[indices[i]]) {
                const dot =
                    faceNormals[face] * faceNormals[neighbor] +
                    faceNormals[face + 1] * faceNormals[neighbor + 1] +
                    faceNormals[face + 2] * faceNormals[neighbor + 2];
                const weight = THREE.MathUtils.smoothstep(dot, 0.88 - (1 - FOLD_SHARPNESS) * 0.18, 0.98);
                nx += faceNormals[neighbor] * weight;
                ny += faceNormals[neighbor + 1] * weight;
                nz += faceNormals[neighbor + 2] * weight;
            }
            const length = Math.hypot(nx, ny, nz) || 1;
            renderPositions[i * 3] = positions[source];
            renderPositions[i * 3 + 1] = positions[source + 1];
            renderPositions[i * 3 + 2] = positions[source + 2];
            renderNormals[i * 3] = nx / length;
            renderNormals[i * 3 + 1] = ny / length;
            renderNormals[i * 3 + 2] = nz / length;
        }

        geometry.attributes.position.needsUpdate = true;
        geometry.attributes.normal.needsUpdate = true;
        geometry.computeBoundingSphere();
        lighting.value = THREE.MathUtils.smoothstep(fold, 0, 0.4);
    }

    function render(time: number) {
        frame = 0;
        if (stopped) {
            return;
        }

        let dt = 1 / 60;
        if (lastTime) {
            dt = Math.min(0.04, (time - lastTime) / 1000);
        }
        lastTime = time;

        const moving = advance(amount, dt, CRUMPLE_SECONDS);
        deform(amount.value);
        renderer.render(scene, camera);

        if (moving) {
            frame = requestAnimationFrame(render);
            return;
        }
        handlers.onDone();
    }

    function loseContext(event: Event) {
        event.preventDefault();
        stopped = true;
        cancelAnimationFrame(frame);
        handlers.onError();
    }

    function stop() {
        if (!canvas.isConnected) {
            return;
        }
        stopped = true;
        cancelAnimationFrame(frame);
        canvas.removeEventListener("webglcontextlost", loseContext);
        geometry.dispose();
        material.dispose();
        grain.dispose();
        texture.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
    }

    canvas.addEventListener("webglcontextlost", loseContext);
    document.body.appendChild(canvas);
    deform(0);
    renderer.render(scene, camera);
    handlers.onReady();
    amount.target = CRUMPLE_AMOUNT;
    frame = requestAnimationFrame(render);

    return { canvas, stop };
}
