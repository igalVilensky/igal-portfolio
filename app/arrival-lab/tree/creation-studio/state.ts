import { validPhysicalData, type PhysicalObjectData } from '../physical-objects';
import { islands, type IslandId } from '../topology';
export const creationsKey = 'tree.creations.v1';
/** Versioned, scene-independent creation data. Unstable poses recover to the last safe placement. */
export const shapes = ['cube', 'rcube', 'sphere', 'cyl', 'cone', 'torus', 'capsule', 'pyramid', 'eye', 'ear', 'wing', 'wheel', 'antenna', 'leg', 'arm', 'horn', 'star'] as const;
export const materials = ['matte', 'glossy', 'metal', 'glass'] as const;
export type Triple = [
    number,
    number,
    number
];
export interface Part {
    t: typeof shapes[number];
    p: Triple;
    r: Triple;
    s: Triple;
    c: string;
    m: typeof materials[number];
}
export interface Creation {
    world?: PhysicalObjectData;
    version: 1;
    id: string;
    name: string;
    env: IslandId;
    design: {
        parts: Part[];
    };
    pos: Triple;
    rotY: number;
    state: 'placed' | 'bed';
}
const triple = (v: unknown, min: number, max: number): v is Triple => Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max);
export function validParts(value: unknown): value is Part[] { return Array.isArray(value) && value.length > 0 && value.length <= 256 && value.every(p => p && typeof p === 'object' && shapes.includes(p.t) && materials.includes(p.m) && triple(p.p, -5, 5) && triple(p.r, -360, 360) && triple(p.s, .01, 3) && typeof p.c === 'string' && /^#[a-f\d]{6}$/i.test(p.c)); }
export function validateRecord(value: unknown): Creation | undefined {
    if (!value || typeof value !== 'object')
        return;
    const d = value as Partial<Creation>;
    if (!validParts(d.design?.parts) || d.env !== undefined && !islands.some(i => i.id === d.env) || d.version !== undefined && d.version !== 1)
        return;
    if (d.id !== undefined && (typeof d.id !== 'string' || !d.id.length || d.id.length > 96))
        return;
    if (d.name !== undefined && (typeof d.name !== 'string' || d.name.length > 80))
        return;
    if (d.world !== undefined && (!validPhysicalData(d.world) || d.world.id !== d.id))
        return;
    if (d.pos !== undefined && !triple(d.pos, d.world ? -10000 : -10, d.world ? 10000 : 10))
        return;
    if (d.rotY !== undefined && (typeof d.rotY !== 'number' || !Number.isFinite(d.rotY) || Math.abs(d.rotY) > 10000))
        return;
    if (d.state !== undefined && !['placed', 'bed', 'held', 'free'].includes(d.state))
        return;
    return { world: d.world ? structuredClone(d.world) : undefined, version: 1, id: d.id || crypto.randomUUID(), name: d.name?.trim() || 'Creation', env: d.env || 'chokhmah', design: { parts: structuredClone(d.design!.parts) }, pos: d.pos ? [...d.pos] : [0, 0, 2.2], rotY: d.rotY || 0, state: d.state === 'bed' ? 'bed' : 'placed' };
}
