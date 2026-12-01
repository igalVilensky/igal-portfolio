import type * as T from 'three';
import type { IslandId, Locale } from '../topology';
export interface Studio {
    root: T.Group;
    readonly modal: boolean;
    readonly editor: boolean;
    readonly held: boolean;
    readonly target: string;
    readonly printer: string;
    readonly count: number;
    canWalk(position: T.Vector3): boolean;
    act(): boolean;
    close(): void;
    key(event: KeyboardEvent): boolean;
    update(dt: number, time: number, current: IslandId, reduced: boolean, allowed?: boolean): void;
    renderEditor(): boolean;
    dispose(): void;
}
export function createStudio(scene: T.Scene, camera: T.PerspectiveCamera, renderer: T.WebGLRenderer, ui: HTMLElement, callbacks: {
    locale(): Locale;
    modal(open: boolean): void;
    event?(type: string): void;
}): Studio;
