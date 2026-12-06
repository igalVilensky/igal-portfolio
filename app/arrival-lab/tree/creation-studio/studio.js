import { PhysicalObjectRegistry } from '../physical-objects';
import {standardMaterial} from '../visual-foundation';
import * as T from 'three';
import { createModelFactory, SH, TPL, PAL } from './model.js';
import { validParts, validateRecord, creationsKey } from './state';
import { studioText, studioCopy } from './copy';
/** Reference-derived workshop adapter. TreePreview owns renderer, input controller and frame scheduling. */
export function createStudio(scene, worldCamera, renderer, ui, callbacks) {
    const $ = s => ui.querySelector(s), V3 = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
    const t = text => studioText(callbacks.locale(), text);
    const originals = new WeakMap();
    let language = '';
    function localizeUi() { const walker = document.createTreeWalker(ui, 4); let node; while (node = walker.nextNode()) {
        if (node.parentElement?.closest('#pill,#hint,#toast'))
            continue;
        const content = node.textContent;
        const raw = originals.get(node) || Object.keys(studioCopy.en).find(k => studioCopy.de[k] === content || studioCopy.ru[k] === content) || content;
        originals.set(node, raw);
        const key = raw.trim();
        node.textContent = raw.replace(key, t(key));
    } for (const el of ui.querySelectorAll('[placeholder],[aria-label],[title]'))
        for (const attr of ['placeholder', 'aria-label', 'title'])
            if (el.hasAttribute(attr)) {
                const key = attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase()) + 'Original';
                if (!el.dataset[key])
                    el.dataset[key] = el.getAttribute(attr);
                el.setAttribute(attr, t(el.dataset[key]));
            } }
    const model = createModelFactory(), { makeModel, mkPart } = model;
    const DEF = { cube: [.6, .6, .6], rcube: [.6, .6, .6], sphere: [.6, .6, .6], cyl: [.5, .6, .5], cone: [.5, .6, .5], torus: [.6, .6, .6], capsule: [.4, .4, .4], pyramid: [.6, .6, .6], eye: [.25, .25, .25], ear: [.25, .4, .12], wing: [.5, .5, .5], wheel: [.5, .5, .5], antenna: [.2, .5, .2], leg: [.22, .45, .22], arm: [.18, .4, .18], horn: [.18, .4, .18], star: [.35, .35, .35] };
    let RM = false, active = false, interactive = false, uiOpen = false, disposed = false;
    const pl = { x: 0, z: 0, yaw: 0 };
    const cv = renderer.domElement, cam = new T.PerspectiveCamera(), W = new T.Group();
    W.name = 'Chokhmah · Creation Studio';
    W.position.set(270, .13, -804);
    scene.add(W);
    const worldPosition=p=>[p[0]+W.position.x,p[1]+W.position.y,p[2]+W.position.z];
    const portableRoot = new T.Group();
    portableRoot.name = 'World physical objects'; portableRoot.position.copy(W.position); scene.add(portableRoot);
    const registry = callbacks.registry || new PhysicalObjectRegistry();
    let currentIsland = 'chokhmah', studioNearby = true;
    const removers = [];
    function listen(target, event, handler, options) { target.addEventListener(event, handler, options); removers.push(() => target.removeEventListener(event, handler, options)); }
    const emit = type => callbacks.event?.(type);
    function disposeMaterials(root) { const mats = new Set(); root.traverse(o => { if (o.material)
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
            mats.add(m); }); mats.forEach(m => m.dispose()); }
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const M = (c, r = .7, m = 0, o) => standardMaterial(c, r, m, o);
    const wood = M('#b98757', .6), dwood = M('#6b4a30', .55), metal = M('#aeb2b7', .3, .9), stone = M('#8e8a84', .8), dark = M('#26272a', .5, .3), warm = new T.MeshBasicMaterial({ color: '#ffd9a0' });
    const occluders=[], geometryCache=new Map();
    const cachedGeometry=(key,build)=>{if(!geometryCache.has(key))geometryCache.set(key,build());return geometryCache.get(key);};
    const bx = (w, h, d, x, y, z, m, p = W) => { const o = new T.Mesh(cachedGeometry(`box:${w},${h},${d}`,()=>new T.BoxGeometry(w,h,d)), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o);if(h>2.3&&(w<.3||d<.3))occluders.push(o); return o; };
    const cy = (rt, rb, h, x, y, z, m, p = W, sg = 20) => { const o = new T.Mesh(cachedGeometry(`cylinder:${rt},${rb},${h},${sg}`,()=>new T.CylinderGeometry(rt,rb,h,sg)), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const sph = (r, x, y, z, m, p = W) => { const o = new T.Mesh(cachedGeometry(`sphere:${r}`,()=>new T.SphereGeometry(r,14,10)), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    // ---------- architecture
    (function () {
        const c = document.createElement('canvas');
        c.width = c.height = 512;
        const g = c.getContext('2d');
        for (let i = 0; i < 8; i++) {
            g.fillStyle = `hsl(${26 + rnd() * 10},42%,${40 + rnd() * 10}%)`;
            g.fillRect(0, i * 64, 512, 64);
            for (let k = 0; k < 50; k++) {
                g.fillStyle = `rgba(60,30,10,${rnd() * .12})`;
                g.fillRect(rnd() * 512, i * 64 + rnd() * 64, 40 + rnd() * 120, 1);
            }
            g.fillStyle = 'rgba(30,15,5,.55)';
            g.fillRect(0, i * 64, 512, 2);
        }
        const t = new T.CanvasTexture(c);
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.repeat.set(4, 3);
        t.colorSpace = T.SRGBColorSpace;
        t.anisotropy = 4;
        const f = new T.Mesh(new T.PlaneGeometry(8, 6), M('#fff', .55, 0, { map: t }));
        f.rotation.x = -PI / 2;
        f.receiveShadow = true;
        W.add(f);
    })();
    const plaster = M('#ece3d3', .95);
    bx(.2, 3.2, 6.4, 4.1, 1.6, 0, plaster);
    bx(.2, 3.2, 6.4, -4.1, 1.6, 0, plaster);
    bx(3.35, 3.2, .2, -2.525, 1.6, 3.1, plaster);
    bx(3.35, 3.2, .2, 2.525, 1.6, 3.1, plaster);
    bx(1.7, .8, .2, 0, 2.8, 3.1, plaster);
    bx(8.4, .9, .2, 0, .45, -3.1, stone);
    bx(8.4, .3, .2, 0, 3.05, -3.1, dwood);
    bx(8.4, .1, 6.4, 0, 3.25, 0, plaster);
    const gl = new T.Mesh(new T.PlaneGeometry(8, 1.9), new T.MeshStandardMaterial({ color: '#bfe0ff', transparent: true, opacity: .1, roughness: 0, depthWrite: false }));
    gl.position.set(0, 1.9, -3.1);
    W.add(gl);gl.material.side=T.DoubleSide;occluders.push(gl);
    for (let x = -4; x <= 4; x += 2)
        bx(.07, 2, .14, x, 1.9, -3.1, dark);
    for (let z = -2.4; z <= 2.4; z += 1.2)
        bx(8, .2, .16, 0, 3.1, z, dwood);
    bx(.06, .04, 6, -3.95, 2.98, 0, warm);
    bx(.06, .04, 6, 3.95, 2.98, 0, warm);
    bx(7.8, .04, .06, 0, 2.98, 2.95, warm);
    for (let i = 0; i < 25; i++)
        if (Math.abs(-3.7 + i * .31) > .95)
            bx(.07, 2.3, .05, -3.7 + i * .31, 1.15, 2.98, i % 3 ? wood : dwood);
    // lights
    const hemi = new T.HemisphereLight('#fff3df', '#6a5238', .6);
    W.add(hemi);
    const sun = new T.DirectionalLight('#ffd9a8', 1.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 30 });
    sun.shadow.bias = -.0006;
    W.add(sun, sun.target);
    for (const [x, y, z, i] of [[-2.4, 2.4, -1.2, .5], [2.5, 2.3, -1.4, .5], [0, 2.4, 1.8, .3]]) {
        const l = new T.PointLight('#ffcf9a', i, 8);
        l.position.set(x, y, z);
        W.add(l);
    }
    // pendant "spark"
    const pend = new T.Group();
    pend.position.set(0, 2.55, 0);
    W.add(pend);
    cy(.004, .004, .7, 0, .35, 0, dark, pend, 6);
    pend.add(new T.Mesh(new T.SphereGeometry(.05, 16, 12), new T.MeshBasicMaterial({ color: '#fff1cf' })));
    const wfm = new T.MeshBasicMaterial({ color: '#ffd89a', wireframe: true, transparent: true, opacity: .45 }), wf = new T.Mesh(new T.IcosahedronGeometry(.22, 1), wfm), wf2 = new T.Mesh(new T.OctahedronGeometry(.13), wfm);
    pend.add(wf, wf2, new T.PointLight('#ffd9a0', .8, 9));
    // ---------- furniture
    bx(1.4, .06, .7, 2.5, .87, -2.6, wood);
    bx(.05, .84, .62, 1.85, .42, -2.6, wood);
    bx(.05, .84, .62, 3.15, .42, -2.6, wood);
    bx(1.3, .03, .6, 2.5, .3, -2.6, wood);
    for (let i = 0; i < 5; i++)
        cy(.07, .07, .05, 1.9 + i * .2, .35, -2.6, M(['#ef5b5b', '#4f9cf0', '#f4d35e', '#7bc67e', '#f4efe6'][i]), W, 16).rotation.x = PI / 2;
    bx(.12, .01, .04, 1.95, .905, -2.45, metal);
    bx(.06, .03, .06, 3.05, .915, -2.45, dark);
    bx(1.6, .05, .7, -2.4, .73, -2.62, wood);
    for (const x of [-3.15, -1.65])
        bx(.04, .71, .6, x, .36, -2.62, dark);
    bx(.6, .36, .03, -2.4, 1.06, -2.88, dark);
    cy(.12, .12, .012, -2.4, .76, -2.8, dark);
    cy(.015, .015, .14, -2.4, .82, -2.88, dark, W, 8);
    const sc_ = document.createElement('canvas');
    sc_.width = 256;
    sc_.height = 148;
    function drawScreen() { const g = sc_.getContext('2d'); g.fillStyle = '#14110f'; g.fillRect(0, 0, 256, 148); const gg = g.createRadialGradient(128, 74, 2, 128, 74, 70); gg.addColorStop(0, '#fff0c8'); gg.addColorStop(1, 'rgba(240,179,94,0)'); g.fillStyle = gg; g.fillRect(0, 0, 256, 148); g.strokeStyle = '#f0b35e'; for (let n = 3; n <= 8; n++) {
        g.beginPath();
        for (let k = 0; k <= n; k++) {
            const a = k / n * PI * 2;
            g.lineTo(128 + Math.cos(a) * n * 7, 74 + Math.sin(a) * n * 7);
        }
        g.stroke();
    } g.fillStyle = '#f6ecdb'; g.font = '12px Georgia'; g.fillText(t('Design desk'), 8, 140); }
    drawScreen();
    const scr = new T.Mesh(new T.PlaneGeometry(.56, .32), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc_) }));
    scr.position.set(-2.4, 1.06, -2.863);
    scr.rotation.y = 0;
    W.add(scr);
    bx(.4, .015, .14, -2.4, .76, -2.5, dark);
    bx(.05, .025, .08, -2.1, .765, -2.5, dark);
    bx(.46, .05, .46, -2.4, .46, -1.75, dark);
    bx(.46, .45, .04, -2.4, .72, -1.53, dark);
    cy(.03, .03, .43, -2.4, .22, -1.75, metal, W, 8);
    cy(.25, .25, .03, -2.4, .03, -1.75, metal);
    cy(.75, .75, .05, 0, .78, 1.1, stone, W, 32);
    cy(.08, .08, .75, 0, .38, 1.1, metal);
    cy(.3, .3, .03, 0, .015, 1.1, metal, W, 24);
    cy(1.8, 1.8, .012, 0, .006, 1.0, M('#a6573f', 1), W, 40).castShadow = false;
    cy(.18, .14, .3, -3.4, .15, 2.4, M('#c8c0b4'), W, 14);
    for (let i = 0; i < 6; i++)
        sph(.22, -3.4 + Math.sin(i * 2) * .16, .55 + i * .1, 2.4 + Math.cos(i * 2) * .16, M('#4f8a48'));
    // filament rack
    bx(.06, 2, 2.2, -3.95, 1, 1.1, dwood);
    const cols = ['#ef5b5b', '#f2a33a', '#f4d35e', '#7bc67e', '#3fb8af', '#4f9cf0', '#8a6cf0', '#e87fc1', '#f4efe6', '#3b3b40', '#9b6b43', '#ffffff'];
    for (let j = 0; j < 3; j++)
        for (let i = 0; i < 4; i++) {
            const sp = cy(.09, .09, .06, -3.87, .5 + j * .55, .3 + i * .5, M(cols[j * 4 + i], .5), W, 18);
            sp.rotation.z = PI / 2;
            cy(.03, .03, .07, -3.87, .5 + j * .55, .3 + i * .5, dark, W, 10).rotation.z = PI / 2;
        }
    for (let j = 0; j < 3; j++)
        bx(.2, .025, 2.2, -3.86, .36 + j * .55, 1.1, dwood);
    // gallery shelves
    const SY = [.55, 1.05, 1.55];
    SY.forEach(y => { bx(.38, .04, 3.6, 3.8, y - .02, .8, wood); bx(.02, .02, 3.5, 3.63, y - .05, .8, warm); const l = new T.PointLight('#ffcf9a', .35, 3); l.position.set(3.6, y + .3, .8); W.add(l); });
    bx(.38, 1.7, .04, 3.8, .85, -1, wood);
    bx(.38, 1.7, .04, 3.8, .85, 2.6, wood);
    bx(.04, 1.7, 3.6, 3.97, .85, .8, dwood);
    // ---------- printer
    const P = new T.Group();
    P.position.set(2.5, .9, -2.6);
    W.add(P);
    const pg = M('#e9e6e1', .5), pd = M('#2a2b2e', .6, .3), pm = M('#b9bcc0', .3, .9), pa = M('#2fa4a0', .4), led = new T.MeshBasicMaterial({ color: '#7fe0a0' });
    bx(.38, .06, .34, 0, .03, 0, pg, P);
    bx(.36, .01, .04, 0, .062, .14, pa, P);
    const BG = new T.Group();
    BG.position.y = .075;
    P.add(BG);
    bx(.22, .014, .22, 0, 0, 0, pm, BG);
    bx(.2, .006, .2, 0, .01, 0, M('#3a3d42', .45, .1), BG);
    for (const x of [-.1, .1]) {
        const r = cy(.005, .005, .3, x, -.002, 0, pm, P, 8);
        r.rotation.x = PI / 2;
        r.position.y = .07;
    }
    bx(.06, .4, .08, -.17, .26, -.1, pg, P);
    for (const x of [-.19, -.15])
        cy(.005, .005, .36, x, .26, -.055, pm, P, 8);
    bx(.004, .34, .012, -.17, .26, -.052, pd, P);
    bx(.02, .004, .004, -.17, .455, -.058, led, P);
    const AR = new T.Group();
    AR.position.set(0, .165, -.04);
    P.add(AR);
    bx(.36, .03, .035, 0, 0, 0, pg, AR);
    for (const y of [-.008, .008])
        cy(.003, .003, .3, 0, y, .02, pm, AR, 6).rotation.z = PI / 2;
    bx(.3, .003, .004, 0, -.017, .0185, led, AR);
    bx(.3, .004, .01, 0, .004, .021, pd, AR);
    const HD = new T.Group();
    HD.position.set(0, 0, .04);
    AR.add(HD);
    bx(.05, .05, .03, 0, 0, -.03, pd, HD);
    bx(.045, .045, .05, 0, -.02, 0, pg, HD);
    bx(.03, .03, .015, 0, -.012, .03, pa, HD);
    bx(.014, .016, .014, 0, -.052, 0, M('#c98c3a', .3, .8), HD);
    const nz = new T.Mesh(new T.ConeGeometry(.006, .014, 10), M('#d6a15a', .3, .9));
    nz.rotation.x = PI;
    nz.position.y = -.07;
    HD.add(nz);
    const SPL = new T.Group();
    SPL.position.set(-.235, .32, -.1);
    P.add(SPL);
    const fm = M('#f2a33a', .6);
    for (const x of [-.027, .027]) {
        const f = cy(.1, .1, .006, x, 0, 0, M('#d9d9dc', .3, 0, { transparent: true, opacity: .6 }), SPL, 24);
        f.rotation.z = PI / 2;
    }
    cy(.076, .076, .048, 0, 0, 0, fm, SPL, 24).rotation.z = PI / 2;
    cy(.025, .025, .06, 0, 0, 0, pd, SPL, 10).rotation.z = PI / 2;
    bx(.03, .02, .02, .0, .0, -.0, pd, SPL).visible = false;
    const fl = new T.Line(new T.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(0, 0, 0), V3(0, 0, 0)]), new T.LineBasicMaterial({ color: '#f2a33a' }));
    fl.frustumCulled = false;
    P.add(fl);
    const DC = document.createElement('canvas');
    DC.width = 160;
    DC.height = 96;
    const dx = DC.getContext('2d'), dtex = new T.CanvasTexture(DC);
    const DS = new T.Group();
    DS.position.set(.12, .05, .18);
    DS.rotation.x = -.5;
    P.add(DS);
    bx(.1, .06, .012, 0, 0, 0, pd, DS);
    const dpl = new T.Mesh(new T.PlaneGeometry(.09, .054), new T.MeshBasicMaterial({ map: dtex }));
    dpl.position.z = .0065;
    DS.add(dpl);
    dtex.colorSpace = T.SRGBColorSpace;
    scr.material.map.colorSpace = T.SRGBColorSpace;
    const PR = { st: 'idle', t: 0, dur: 0, m: null, rec: null, name: '' }, CP = new T.Plane(V3(0, -1, 0), 0), BED = .088, NOZ = .077;
    function disp() { const k = PR.st == 'print' ? PR.t / PR.dur : PR.st == 'done' ? 1 : 0; dx.fillStyle = '#0b1418'; dx.fillRect(0, 0, 160, 96); dx.fillStyle = PR.st == 'print' ? '#ffb35c' : PR.st == 'done' ? '#7fd3ff' : '#7fe0a0'; dx.font = 'bold 16px sans-serif'; dx.fillText(t(PR.st == 'print' ? 'PRINTING' : PR.st == 'done' ? 'COMPLETE' : 'READY'), 8, 22); dx.font = '12px sans-serif'; dx.fillStyle = '#cfd8dc'; dx.fillText(PR.name || t('Waiting for a design'), 8, 42); dx.fillText(t('Nozzle ') + (PR.st == 'print' ? 220 : 28) + ' C', 8, 60); dx.fillStyle = '#223'; dx.fillRect(8, 74, 144, 6); dx.fillStyle = '#ffb35c'; dx.fillRect(8, 74, 144 * k, 6); dtex.needsUpdate = true; }
    const setLed = () => led.color.set(PR.st == 'print' ? '#ffb35c' : PR.st == 'done' ? '#7fd3ff' : '#7fe0a0');
    bx(1.7, .04, 4, 0, -.015, 5.1, stone);
    for (const x of [-.88, .88])
        bx(.08, 2.4, .28, x, 1.2, 3.1, dwood);
    bx(1.84, .08, .28, 0, 2.4, 3.1, dwood);
    bx(1.7, .025, 1.2, 0, .012, 3.6, wood);
    for (let r = 0; r < 4; r++)
        for (let c = 0; c < 12; c++)
            bx(.024, .004, .023, -2.58 + c * .03, .771, -2.55 + r * .029, metal);
    const COL = [[1.8, 3.2, -3, -2.25], [-3.2, -1.6, -3, -2.3], [-.75, .75, .35, 1.85], [3.55, 4, -1.05, 2.65], [-4, -3.5, 0, 2.25], [-2.65, -2.15, -2.05, -1.5], [-3.7, -3.1, 2.1, 2.7]];
    const SF = [{ x0: -3.8, x1: 3.8, z0: -2.9, z1: 2.9, y: 0 }, { x0: 1.85, x1: 3.15, z0: -2.9, z1: -2.3, y: .9 }, { x0: -3.15, x1: -1.65, z0: -2.95, z1: -2.3, y: .755 }, { x0: -.65, x1: .65, z0: .45, z1: 1.75, y: .805 }, ...SY.map(y => ({ x0: 3.62, x1: 3.96, z0: -.95, z1: 2.55, y }))];
    const free = (x, z, r) => x > -3.85 + r && x < 3.85 - r && z > -2.85 + r && z < 2.85 - r && !COL.some(b => x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r);
    const out = (p, r) => { for (const b of COL)
        if (p.x > b[0] - r && p.x < b[1] + r && p.z > b[2] - r && p.z < b[3] + r) {
            const d = [p.x - (b[0] - r), b[1] + r - p.x, p.z - (b[2] - r), b[3] + r - p.z], i = d.indexOf(Math.min(...d));
            if (i == 0)
                p.x = b[0] - r;
            else if (i == 1)
                p.x = b[1] + r;
            else if (i == 2)
                p.z = b[2] - r;
            else
                p.z = b[3] + r;
        } };
    const inS = (s, x, z) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1;
    const foreignRecords = [], OBJ = new Map(), KEY = creationsKey, ENV = 'chokhmah', uid = () => crypto.randomUUID();
    let held = null, spin = 0, inspecting = false;
    const ser = r => ({ world: registry.get(r.id), version: 1, id: r.id, name: r.name, env: r.env, design: r.design, pos: r.pos, rotY: r.state === 'held' || r.state === 'free' ? r.safeRot || 0 : r.g.rotation.y, state: r.state == 'bed' ? 'bed' : 'placed' });
    function save() { try {
        localStorage.setItem(KEY, JSON.stringify({ version: 1, objects: [...foreignRecords, ...[...OBJ.values()].map(ser)], job: PR.st === 'print' ? { name: PR.name, parts: PR.parts } : null }));
    }
    catch (e) { } }
    function addRec(d) {
        d = validateRecord(d);
        if (!d)
            throw new Error('Invalid creation');
        if (OBJ.has(d.id) || foreignRecords.some(r => r.id === d.id)){
            d.id = uid(); if(d.world)d.world.id=d.id;
        }
        const m = makeModel(d.design.parts), r = { id: d.id || uid(), name: d.name || 'Creation', env: d.env || ENV, design: { parts: d.design.parts, scale: m.sc }, g: m.g, h: m.h, r: Math.hypot(m.r, m.r), v: V3(0, 0, 0), state: d.state || 'placed', pos: d.pos };
        r.g.userData.id = r.id;
        registry.register(d.world ? {...d.world,state:'placed'} : {version:1,id:r.id,type:'printed-creation',reconstruction:r.design,appearance:r.design.parts.map(p=>({c:p.c,m:p.m})),origin:'chokhmah:creation-studio',island:'chokhmah',environment:'creation-studio',position:worldPosition(r.pos),rotation:[0,d.rotY||0,0],scale:[1,1,1],capabilities:{pickup:true,rotate:true,throw:true},state:'placed',persistent:true},r.g);
        OBJ.set(r.id, r);
        if (r.state == 'bed' && !PR.rec) {
            BG.add(r.g);
            r.g.position.set(0, .013, 0);
            PR.st = 'done';
            PR.rec = r;
            PR.name = r.name;
            setLed();
            disp();
        }
        else {
            r.state = 'placed';
            portableRoot.add(r.g);
            const p = r.pos || [0, 0, 0];
            if (!r.pos)
                r.pos = [0, 0, 1.6];
            r.g.position.set(...r.pos);
            r.g.rotation.y = d.rotY || 0;
            if(d.world){r.pos=d.world.position.map((n,i)=>n-W.position.getComponent(i));r.g.position.set(...r.pos);r.g.rotation.set(...d.world.rotation);r.g.scale.set(...d.world.scale);}
        }
        return r;
    }
    // ---------- interaction
    const D = V3(0, 0, 0), TMP = V3(0, 0, 0), ST = V3(-2.4, .95, -2.7);
    let aimT = null, tgtI = null;
    const ring = new T.Mesh(new T.RingGeometry(.9, 1, 28), new T.MeshBasicMaterial({ color: '#7fe0a0', transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false }));
    ring.rotation.x = -PI / 2;
    ring.visible = false;
    portableRoot.add(ring);
    const obstructionRay=new T.Raycaster(),obstructionPoint=new T.Vector3();
    function obstructed(point,radius){obstructionPoint.copy(point).add(W.position);if(callbacks.placement?.visible&&!callbacks.placement.visible(worldCamera.position,obstructionPoint,radius))return true;obstructionPoint.sub(worldCamera.position);obstructionRay.far=Math.max(0,obstructionPoint.length()-radius);obstructionRay.set(worldCamera.position,obstructionPoint.normalize());return obstructionRay.intersectObjects(occluders,false).length>0;}
    function aim() {
        cam.getWorldDirection(D);
        aimT = null;
        let bt = 2.3;
        if (!held)
            for (const r of OBJ.values()) {
                if(!r.g.visible)continue;
                TMP.copy(r.g.position);
                if (r.state === 'bed')
                    TMP.set(2.5, .988, -2.6);
                TMP.y += r.h / 2;
                const v = TMP.sub(cam.position), t = v.dot(D);
                if (t < .15 || t > bt)
                    continue;
                if (v.addScaledVector(D, -t).length() < Math.max(.13, r.r + .07)&&!obstructed(r.state==='bed'?new T.Vector3(2.5,1.04,-2.6):r.g.position,r.r)) {
                    bt = t;
                    aimT = { k: 'o', r };
                }
            }
        if (!aimT && !held && studioNearby) {
            const v = ST.clone().sub(cam.position), t = v.dot(D);
            if (t > .2 && t < 2.7 && v.addScaledVector(D, -t).length() < .6&&!obstructed(ST,.1))
                aimT = { k: 'ws' };
        }
    }
    function target() {
        const r = held, c = cam.position;
        if(!studioNearby){
            const hit=callbacks.placement?.(worldCamera,r.r,r.h,currentIsland,r.g);
            if(!hit)return {x:0,y:0,z:0,ok:false};
            const p=hit.position.clone().sub(W.position);
            if(obstructed(p,r.r))return {x:p.x,y:p.y,z:p.z,ok:false};
            const ok=![...OBJ.values()].some(o=>o!==r&&o.g.visible&&o.state!=='held'&&Math.abs(o.g.position.y-p.y)<r.h&&Math.hypot(o.g.position.x-p.x,o.g.position.z-p.z)<o.r+r.r);
            return {x:p.x,y:p.y,z:p.z,ok,environment:hit.environment};
        }
        cam.getWorldDirection(D);
        let best = null, bt = 1e9;
        for (const s of SF) {
            if (!s.y || D.y >= -.01)
                continue;
            const t = (s.y - c.y) / D.y;
            if (t < 0 || t > 2.7)
                continue;
            const x = c.x + D.x * t, z = c.z + D.z * t;
            if (inS(s, x, z) && t < bt) {
                bt = t;
                best = { x: Math.max(s.x0 + r.r, Math.min(s.x1 - r.r, x)), y: s.y, z: Math.max(s.z0 + r.r, Math.min(s.z1 - r.r, z)), f: 0 };
            }
        }
        if (!best) {
            let x, z;
            if (D.y < -.2) {
                const t = -c.y / D.y;
                x = c.x + D.x * Math.min(t, 2.2);
                z = c.z + D.z * Math.min(t, 2.2);
            }
            else {
                x = c.x + Math.sin(pl.yaw) * -1.1;
                z = c.z - Math.cos(pl.yaw) * 1.1;
            }
            best = { x, y: 0, z, f: 1 };
        }
        let ok = safePlacement([best.x, best.y, best.z], r.g.rotation.y, r.r, r);
        if (ok)
            for (const o of OBJ.values())
                if (o !== r && o.state != 'held' && o.g.parent === portableRoot) {
                    const dx = o.g.position.x - best.x, dz = o.g.position.z - best.z;
                    if (Math.abs(o.g.position.y - best.y) < .2 && Math.hypot(dx, dz) < (o.r + r.r) * .9)
                        ok = false;
                }
        best.ok = ok;
        return best;
    }
    function say(message) { const e = $('#toast'); e.textContent = t(message); clearTimeout(say.t); say.t = setTimeout(() => e.textContent = '', 2600); }
    function act() {
        if (uiOpen)
            return;
        if (held) {
            const t = target();
            if (!t.ok) {
                say('No room there');
                return;
            }
            const r = held;
            held = null;
            r.state = 'placed';
            r.pos = [t.x, t.y, t.z];
            r.safeRot = r.g.rotation.y;
            registry.release(r.id); registry.update(r.id,{island:currentIsland,environment:t.environment||'creation-studio',position:worldPosition(r.pos),rotation:[0,r.safeRot,0]});
            emit('place');
            r.g.position.set(t.x, t.y, t.z);
            save();
            return;
        }
        if (aimT && aimT.k == 'ws')
            edOpen();
        else if (aimT && aimT.k == 'o')
            pickUp(aimT.r);
    }
    function pickUp(r) { if (registry.held && registry.held !== r.id) return; const wp = r.g.getWorldPosition(V3(0, 0, 0)); portableRoot.attach(r.g); if (PR.rec === r) {
        PR.st = 'idle';
        PR.rec = null;
        PR.name = '';
        setLed();
        disp();
        r.pos = findSpace(r.r, r) || [0, 0, 2.2];
    } r.safeRot = r.g.rotation.y; held = r; registry.pickup(r.id); inspecting = false; emit('pickup'); r.state = 'held'; r.v.set(0, 0, 0); spin = 0; registry.update(r.id,{position:worldPosition(r.pos),rotation:[0,r.safeRot,0]}); save(); }
    function drop() { if (!held)
        return; const r = held; held = null; r.v.set(0, 0, 0); r.state = 'free'; registry.release(r.id,'moving'); r.motionIsland=currentIsland; r.motionEnvironment=studioNearby?'creation-studio':'island-exterior'; inspecting = false; emit('drop'); save(); }
    function thr() { if (!held)
        return; const r = held; held = null; cam.getWorldDirection(D); r.v.copy(D).multiplyScalar(2.6); r.v.y += 1; r.state = 'free'; registry.release(r.id,'moving'); r.motionIsland=currentIsland; r.motionEnvironment=studioNearby?'creation-studio':'island-exterior'; emit('throw'); save(); }
    function physics(dt) {
        for (const r of OBJ.values()) {
            if (r.state != 'free')
                continue;
            const g = r.g, py = g.position.y;
            const location=registry.get(r.id);
            if(r.motionEnvironment!=='creation-studio' || Math.abs(g.position.x)>3.85 || Math.abs(g.position.z)>2.85){
                const worldPos=g.position.clone().add(W.position);
                const status=callbacks.placement?.step?.(worldPos,r.v,r.r,r.h,r.motionIsland||location.island,dt)||'recover';
                if(status==='recover'){g.position.set(...r.pos);g.rotation.set(0,r.safeRot||0,0);r.v.set(0,0,0);r.state='placed';registry.release(r.id);save();continue;}
                g.position.copy(worldPos).sub(W.position);
                if(status==='settled'){r.pos=g.position.toArray();r.safeRot=g.rotation.y;r.state='placed';registry.release(r.id);registry.update(r.id,{island:r.motionIsland||location.island,environment:callbacks.placement?.environment?.(worldPos)||r.motionEnvironment||location.environment,position:worldPosition(r.pos),rotation:[0,r.safeRot,0]});emit('impact');save();}
                continue;
            }
            r.v.y -= 9.8 * dt;
            g.position.addScaledVector(r.v, dt);
            const p = g.position;
            if (p.x < -3.85 + r.r || p.x > 3.85 - r.r) {
                p.x = Math.max(-3.85 + r.r, Math.min(3.85 - r.r, p.x));
                r.v.x *= -.35;
            }
            if (p.z < -2.85 + r.r || p.z > 2.85 - r.r) {
                p.z = Math.max(-2.85 + r.r, Math.min(2.85 - r.r, p.z));
                r.v.z *= -.35;
            }
            let by = -1;
            for (const s of SF)
                if (r.v.y <= 0 && py >= s.y - .03 && p.y <= s.y && inS(s, p.x, p.z) && s.y > by)
                    by = s.y;
            if (by >= 0) {
                p.y = by;
                if (!safePlacement([p.x, p.y, p.z], g.rotation.y, r.r, r)) {
                    const spot = findSpace(r.r, r);
                    if (spot)
                        p.set(...spot);
                    else
                        p.set(...r.pos);
                }
                r.v.set(0, 0, 0);
                r.state = 'placed';
                r.pos = [p.x, p.y, p.z];
                r.safeRot = g.rotation.y;
                registry.release(r.id);registry.update(r.id,{position:worldPosition(r.pos),rotation:[0,r.safeRot,0]});
                emit('impact');
                save();
            }
        }
    }
    const ES = new T.Scene(), EC = new T.PerspectiveCamera(50, 1, .05, 100), EG = new T.Group();
    ES.background = new T.Color('#2a231e');
    ES.add(EG, new T.GridHelper(8, 32, 0xf0b35e, 0x4a4038), new T.HemisphereLight('#fff6e6', '#5a4a3a', .9));
    const ed1 = new T.DirectionalLight('#fff', .9);
    ed1.position.set(3, 6, 4);
    ES.add(ed1);
    const bh = new T.BoxHelper(new T.Object3D(), 0xffd36a);
    bh.visible = false;
    ES.add(bh);
    const ed = { open: false, parts: [], sel: -1, hist: [], hi: -1, col: '#4f9cf0' }, orb = { yaw: .7, pit: .4, d: 6.5 };
    function renderChoices() {
        $('#shapes').innerHTML = SH.map(s => `<button data-t="${s[0]}" title="${t('Add ') + t(s[2])}"><b>${s[1]}</b>${t(s[2])}</button>`).join('');
        $('#etpl').innerHTML = `<option value="">${t('Templates')}</option>` + Object.keys(TPL).map(k => `<option value="${k}">${t(k)}</option>`).join('');
        $('#sw').innerHTML = PAL.map(c => `<button style="background:${c}" data-c="${c}" aria-label="${t('Color ') + c}"></button>`).join('');
    }
    renderChoices();
    const SL = [['Move X', 'p', 0, -2.5, 2.5, .05], ['Move Y', 'p', 1, -.3, 3.5, .05], ['Move Z', 'p', 2, -2.5, 2.5, .05], ['Turn X', 'r', 0, -180, 180, 15], ['Turn Y', 'r', 1, -180, 180, 15], ['Turn Z', 'r', 2, -180, 180, 15], ['Width', 's', 0, .05, 3, .05], ['Height', 's', 1, .05, 3, .05], ['Depth', 's', 2, .05, 3, .05]];
    $('#sl').innerHTML = SL.map((s, i) => `<label>${s[0]}<input type="range" data-i="${i}" min="${s[3]}" max="${s[4]}" step="${s[5]}" value="0"></label>`).join('');
    const clone = o => JSON.parse(JSON.stringify(o));
    function build() { EG.children.slice().forEach(c => { disposeMaterials(c); EG.remove(c); }); ed.parts.forEach((p, i) => EG.add(mkPart(p, null, i))); const g = EG.children[ed.sel]; bh.visible = !!g; if (g) {
        bh.setFromObject(g);
    } }
    function sync() { const p = ed.parts[ed.sel]; ui.querySelectorAll('#sl input').forEach(i => { const s = SL[i.dataset.i]; i.disabled = !p; if (p)
        i.value = p[s[1]][s[2]]; }); $('#emat').value = p ? p.m : 'matte'; $('#emat').disabled = !p; ['bg', 'sm', 'dup', 'del'].forEach(k => $('#' + k).disabled = !p); $('#eu').disabled = ed.hi < 1; $('#er').disabled = ed.hi >= ed.hist.length - 1; }
    function commit() { ed.hist.splice(ed.hi + 1); ed.hist.push(JSON.stringify({ p: ed.parts, s: ed.sel })); if (ed.hist.length > 80)
        ed.hist.shift(); ed.hi = ed.hist.length - 1; sync(); }
    function restore() { const s = JSON.parse(ed.hist[ed.hi]); ed.parts = s.p; ed.sel = s.s; build(); sync(); }
    function undo() { if (ed.hi > 0) {
        ed.hi--;
        restore();
    } }
    function redo() { if (ed.hi < ed.hist.length - 1) {
        ed.hi++;
        restore();
    } }
    function delP() { if (ed.sel < 0)
        return; ed.parts.splice(ed.sel, 1); ed.sel = -1; build(); commit(); }
    $('#shapes').onclick = e => { const b = e.target.closest('button'); if (!b)
        return; if (ed.parts.length >= 256) {
        say('Too many parts');
        return;
    } const t = b.dataset.t, s = DEF[t].slice(), n = ed.parts.length; ed.parts.push({ t, p: [((n * 37) % 7 - 3) * .12, Math.max(.3, s[1] * (t == 'capsule' ? .75 : .5)), ((n * 53) % 7 - 3) * .12], r: [0, 0, 0], s, c: t == 'eye' ? '#ffffff' : ed.col, m: 'matte' }); ed.sel = n; emit('part-select'); build(); commit(); };
    $('#sw').onclick = e => { const c = e.target.dataset.c; if (!c)
        return; ed.col = c; if (ed.sel >= 0) {
        ed.parts[ed.sel].c = c;
        build();
        commit();
    } };
    $('#emat').onchange = e => { if (ed.sel < 0)
        return; ed.parts[ed.sel].m = e.target.value; build(); commit(); };
    listen($('#sl'), 'input', e => { const p = ed.parts[ed.sel]; if (!p)
        return; const s = SL[e.target.dataset.i]; p[s[1]][s[2]] = +e.target.value; build(); });
    listen($('#sl'), 'change', () => commit());
    const scl = f => { const p = ed.parts[ed.sel]; if (!p)
        return; p.s = p.s.map(v => Math.max(.05, Math.min(3, v * f))); build(); commit(); sync(); };
    $('#bg').onclick = () => scl(1.15);
    $('#sm').onclick = () => scl(.87);
    $('#dup').onclick = () => { const p = ed.parts[ed.sel]; if (!p)
        return; if (ed.parts.length >= 256)
        return; const c = clone(p); c.p[0] = Math.min(2.5, c.p[0] + .2); c.p[2] = Math.min(2.5, c.p[2] + .2); ed.parts.push(c); ed.sel = ed.parts.length - 1; build(); commit(); };
    $('#del').onclick = delP;
    $('#eu').onclick = undo;
    $('#er').onclick = redo;
    $('#etpl').onchange = e => { const k = e.target.value; if (!Object.hasOwn(TPL, k))
        return; ed.parts = clone(TPL[k]); $('#ename').value = t(k); ed.sel = -1; build(); commit(); e.target.value = ''; };
    function edOpen() { ed.open = uiOpen = true; ed.parts = []; ed.sel = -1; ed.hist = []; ed.hi = -1; $('#ename').value = ''; build(); commit(); $('#ed').hidden = false; emit('editor-open'); ui.classList.add('ing'); callbacks.modal(true); if (document.pointerLockElement)
        document.exitPointerLock(); }
    function edClose() { ed.open = uiOpen = false; $('#ed').hidden = true; ui.classList.remove('ing'); callbacks.modal(false); }
    $('#ex').onclick = edClose;
    $('#eprint').onclick = () => {
        if (!ed.parts.length) {
            say('Add a shape first');
            return;
        }
        if (PR.st != 'idle') {
            say(PR.st == 'print' ? 'The printer is busy. Try again when it finishes.' : 'Collect the finished object from the printer first.');
            return;
        }
        const name = $('#ename').value.trim() || t('Creation') + ' ' + (OBJ.size + 1), parts = clone(ed.parts);
        edClose();
        startPrint(name, parts);
    };
    // editor orbit/select
    const pts = new Map();
    let moved = 0;
    const rc = new T.Raycaster();
    listen(cv, 'pointerdown', e => { if (!ed.open)
        return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; cv.setPointerCapture(e.pointerId); });
    listen(cv, 'pointermove', e => {
        if (!ed.open || !pts.has(e.pointerId))
            return;
        const p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
        moved += Math.abs(dx) + Math.abs(dy);
        if (pts.size == 2) {
            const o = [...pts.entries()].find(a => a[0] != e.pointerId)[1], d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
            orb.d = Math.max(2, Math.min(14, orb.d * d0 / Math.max(d1, 1)));
        }
        else {
            orb.yaw -= dx * .008;
            orb.pit = Math.max(-.2, Math.min(1.4, orb.pit + dy * .008));
        }
        p.x = e.clientX;
        p.y = e.clientY;
    });
    listen(cv, 'pointerup', e => { if (!ed.open)
        return; if (pts.size == 1 && moved < 6) {
        rc.setFromCamera({ x: (e.clientX - cv.getBoundingClientRect().left) / cv.clientWidth * 2 - 1, y: -(e.clientY - cv.getBoundingClientRect().top) / cv.clientHeight * 2 + 1 }, EC);
        const h = rc.intersectObjects(EG.children, true)[0];
        ed.sel = h ? h.object.userData.pi : -1;
        build();
        sync();
    } pts.delete(e.pointerId); });
    listen(cv, 'pointercancel', e => pts.delete(e.pointerId));
    function startPrint(name, parts) {
        if (PR.st !== 'idle' || !validParts(parts))
            return false;
        const m = makeModel(parts, [CP]);
        m.g.traverse(o => { o.castShadow = false; });
        m.g.position.set(0, .013, 0);
        BG.add(m.g);
        PR.st = 'print';
        PR.t = 0;
        PR.dur = Math.min(28, 10 + parts.length * 1.6);
        PR.m = m;
        PR.name = name;
        PR.parts = parts;
        setLed();
        disp();
        save();
        emit('print-start');
        say(t('Printing “') + name + '”');
        return true;
    }
    function printStep(dt) {
        PR.t += dt;
        const k = Math.min(1, PR.t / PR.dur), lv = k * PR.m.h + .0015, r = Math.max(.02, PR.m.r + .004), ph = PR.t * (RM ? 3 : 12);
        CP.constant = W.position.y + P.position.y + .075 + .013 + lv;
        AR.position.y = BED + lv + NOZ;
        HD.position.x = Math.sin(ph) * r;
        BG.position.z = Math.sin(PR.t * 3.1) * r * .6;
        SPL.rotation.x -= dt * 2;
        if (k >= 1) {
            disposeMaterials(PR.m.g);
            BG.remove(PR.m.g);
            BG.position.z = 0;
            const rec = addRec({ name: PR.name, design: { parts: PR.parts }, state: 'bed' });
            PR.st = 'done';
            PR.rec = rec;
            PR.m = null;
            setLed();
            disp();
            save();
            emit('print-complete');
            say('Print complete. Walk over and pick it up.');
        }
    }
    function openCol() { if (ed.open)
        return; uiOpen = true; $('#col').hidden = false; if (document.exitPointerLock)
        document.exitPointerLock(); callbacks.modal(true); renderCol(); }
    function closeCol() { uiOpen = false; $('#col').hidden = true; callbacks.modal(false); }
    function renderCol() {
        const l = $('#list');
        l.innerHTML = OBJ.size ? '' : '<p>Nothing here yet. Build something at the design desk.</p>';
        for (const r of OBJ.values()) {
            const d = document.createElement('div');
            d.className = 'it';
            d.innerHTML = `<input value="" maxlength="24" aria-label="Rename"><button>Bring</button><button>Delete</button>`;
            const [i, b, x] = d.children;
            i.value = r.name;
            i.onchange = () => { r.name = i.value || r.name; if (PR.rec === r) {
                PR.name = r.name;
                disp();
            } save(); };
            b.onclick = () => { if (held === r || r.state == 'bed' || r.state == 'held')
                return; const spot = findSpace(r.r, r, true); if (!spot) {
                say('No room there');
                return;
            } registry.update(r.id,{island:'chokhmah',environment:'creation-studio',position:worldPosition(spot),rotation:[0,r.g.rotation.y,0]}); const p = V3(...spot); r.g.position.copy(p); r.pos = [p.x, 0, p.z]; r.state = 'placed'; save(); closeCol(); };
            x.onclick = () => { if (held === r)
                held = null; if (PR.rec === r) {
                PR.st = 'idle';
                PR.rec = null;
                PR.name = '';
                setLed();
                disp();
            } r.g.parent && r.g.parent.remove(r.g); disposeMaterials(r.g); OBJ.delete(r.id); registry.remove(r.id); save(); renderCol(); };
            l.appendChild(d);
        }
        localizeUi();
    }
    $('#bcol').onclick = openCol;
    $('#cclose').onclick = closeCol;
    $('#cexp').onclick = () => { const t = $('#cta'); t.value = JSON.stringify([...OBJ.values()].map(ser), null, 1); t.select(); };
    $('#cimp').onclick = () => { try {
        let a = JSON.parse($('#cta').value);
        if (a.version === 1 && Array.isArray(a.objects))
            a = a.objects;
        if (!Array.isArray(a))
            a = [a];
        const records = a.map(validateRecord);
        if (records.some(r => !r||r.env!=='chokhmah'))
            throw new Error('Invalid creation');
        let n = 0;const imported=[];
        try{for (const d of records) {
            d.state = 'placed';
            if (!d.world && d.env !== 'chokhmah')
                throw new Error('Unsupported environment');
            if (!safePlacement(d.pos, d.rotY, .11))
                d.pos = findSpace(.11);
            if (!d.pos)
                throw new Error('No room there');
            imported.push(addRec(d));
            n++;
        }}catch(error){for(const r of imported){disposeMaterials(r.g);r.g.removeFromParent();OBJ.delete(r.id); registry.remove(r.id);}throw error;}
        save();
        renderCol();
        say(n + t(' imported'));
    }
    catch (e) {
        say('Invalid JSON');
    } };
    const equipment = [{ x0: 2.13, x1: 2.71, z0: -2.8, z1: -2.39, y0: .9, y1: 1.42 }, { x0: -2.72, x1: -2.08, z0: -2.94, z1: -2.84, y0: .755, y1: 1.25 }, { x0: -2.61, x1: -2.19, z0: -2.58, z1: -2.42, y0: .755, y1: .79 }, { x0: -2.14, x1: -2.06, z0: -2.55, z1: -2.45, y0: .755, y1: .8 }];
    function safePlacement(pos, rotation, r, ignore) { if (!pos)
        return false; const [x, y, z] = pos; const supported = SF.some(s => Math.abs(s.y - y) < .02 && x - r >= s.x0 && x + r <= s.x1 && z - r >= s.z0 && z + r <= s.z1); if (!supported || y === 0 && !free(x, z, r))
        return false; if (Math.abs(y - .805) < .02 && Math.hypot(x, z - 1.1) + r > .75)
        return false; if (equipment.some(b => x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + (ignore?.h || .15) > b.y0 + .001 && y < b.y1 - .001))
        return false; return ![...OBJ.values()].some(o => o !== ignore && o.state !== 'held' && o.state !== 'bed' && Math.abs(o.g.position.y - y) < .2 && Math.hypot(o.g.position.x - x, o.g.position.z - z) < o.r + r); }
    function findSpace(r, ignore, nearPlayer = false) { if (nearPlayer) {
        for (let radius = .8; radius <= 2; radius += .2)
            for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
                const p = [pl.x + Math.sin(pl.yaw + angle) * radius, 0, pl.z - Math.cos(pl.yaw + angle) * radius];
                if (safePlacement(p, 0, r, ignore))
                    return p;
            }
        return null;
    } for (let z = 2.5; z > -2.8; z -= .25)
        for (let x = -3.3; x < 3.3; x += .25)
            if (safePlacement([x, 0, z], 0, r, ignore))
                return [x, 0, z]; return null; }
    function recoverHeld() { if (!held)
        return; held.g.position.set(...held.pos); held.g.rotation.set(0, held.safeRot || 0, 0); held.state = 'placed'; registry.release(held.id); held = null; ring.visible = false; save(); }
    function close() { if (ed.open)
        edClose(); if (uiOpen)
        closeCol(); for (const id of pts.keys())
        if (cv.hasPointerCapture?.(id))
            cv.releasePointerCapture(id); pts.clear(); }
    function canWalk(position) {
        const x = position.x - W.position.x, z = position.z - W.position.z, r = .28;
        if (Math.abs(x) > 4.5 || Math.abs(z) > 3.6)
            return true;
        if (Math.abs(x) > 3.72 && Math.abs(x) < 4.5 && Math.abs(z) < 3.6)
            return false;
        if (z < -2.72 && z > -3.6)
            return false;
        if (z > 2.72 && z < 3.5 && Math.abs(x) > .55)
            return false;
        return !COL.some(b => x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r);
    }
    function nearest() { if (!active || uiOpen)
        return ''; return held ? t('E place · F throw · R turn') : aimT ? aimT.k === 'ws' ? t('E open the design desk') : t(PR.rec === aimT.r ? 'E collect “' : 'E pick up “') + aimT.r.name + '”' : ''; }
    function actWorld() { if (disposed || !active || !interactive)
        return false; aim(); const consumed = !!held || !!aimT; act(); return consumed; }
    listen(cv, 'wheel', e => { if (!active)
        return; if (ed.open)
        orb.d = Math.max(2, Math.min(14, orb.d * (1 + e.deltaY * .001)));
    else if (held)
        spin += e.deltaY * .003; }, { passive: true });
    $('#bDrop').onclick = drop;
    $('#bInspect').onclick = () => inspecting = !inspecting;
    $('#bUse').onclick = actWorld;
    $('#bThrow').onclick = thr;
    $('#bTurn').onclick = () => spin += .6;
    listen(ui, 'keydown', e => { if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
        return;
    } if (ed.open && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
    } if (ed.open && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
    } if (e.key === 'Tab' && uiOpen) {
        const panel = ed.open ? $('#ed') : $('#col');
        const nodes = [...panel.querySelectorAll('button,input,select,textarea')].filter(n => !n.disabled);
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        }
        else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    } });
    listen(window, 'pagehide', save);
    let dispT = 0;
    try {
        const originalSaved=localStorage.getItem(KEY);
        try{if(originalSaved&&!localStorage.getItem('tree.creations.pre-world.v1'))localStorage.setItem('tree.creations.pre-world.v1',originalSaved);}catch{}
        const data = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('chokhmah.creations.v1') || '[]'), records = Array.isArray(data) ? data : data.version === 1 ? data.objects : [];
        for (const value of records || []) {
            try {
                const d = validateRecord(value);
                if (!d || OBJ.has(d.id) || foreignRecords.some(r=>r.id===d.id))
                    continue;
                if (!d.world && d.env !== 'chokhmah') {
                    if (!foreignRecords.some(r => r.id === d.id)){if(OBJ.has(d.id))d.id=uid();foreignRecords.push(d);}
                    continue;
                }
                if (!d.world && d.state !== 'bed' && !safePlacement(d.pos, d.rotY, .11))
                    d.pos = findSpace(.11);
                if (d.pos)
                    addRec(d);
            }
            catch { }
        }
        if (data.job && validParts(data.job.parts) && PR.st === 'idle')
            startPrint(String(data.job.name || 'Creation').slice(0, 80), data.job.parts);
    }
    catch { }
    disp();
    setLed();
    W.updateMatrixWorld(true);portableRoot.updateMatrixWorld(true);
    const euler = new T.Euler();
    return { registry, root: W, canWalk, get modal() { return uiOpen; }, get editor() { return ed.open; }, get held() { return !!held; }, get target() { return nearest(); }, get printer() { return PR.st; }, get count() { return OBJ.size; }, act: actWorld, close,
        key(e) { if (disposed || !active || !interactive)
            return false; if (uiOpen) {
            if (e.code === 'Escape') {
                close();
                return true;
            }
            return false;
        } if (!/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName || '')) {
            if (e.code === 'KeyC') {
                openCol();
                return true;
            }
            if (e.code === 'KeyG' && held) {
                drop();
                return true;
            }
            if (e.code === 'KeyI' && held) {
                inspecting = !inspecting;
                return true;
            }
            if (e.code === 'KeyR' && held) {
                spin += .6;
                return true;
            }
            if (e.code === 'KeyF' && held) {
                thr();
                return true;
            }
            if (e.code === 'Escape' && held) {
                recoverHeld();
                return true;
            }
        } return false; },
        update(dt, time, current, reduced, allowed = true) {
            if (disposed)
                return;
            if (language !== callbacks.locale()) {
                language = callbacks.locale();
                renderChoices();
                localizeUi();
                disp();
                drawScreen();
                scr.material.map.needsUpdate = true;
            }
            RM = reduced;
            interactive = allowed;
            const was = active;
            currentIsland=current;
            studioNearby=current==='chokhmah'&&Math.abs(worldCamera.position.x-W.position.x)<3.85&&Math.abs(worldCamera.position.z-W.position.z)<2.85;
            active = current === 'chokhmah' && Math.abs(worldCamera.position.x - W.position.x) < 6 && Math.abs(worldCamera.position.z - W.position.z) < 6;
            W.visible = current === 'chokhmah';
            for(const r of OBJ.values())r.g.visible=r===held||(r.state==='free'?r.motionIsland:registry.island(r.id))===current;
            active=active||!!held||[...OBJ.values()].some(r=>r.state!=='bed'&&r.g.visible&&r.g.getWorldPosition(TMP).distanceTo(worldCamera.position)<3);
            ui.hidden = !active;

            if (was && !active) close();
            sun.visible = hemi.visible = current === 'chokhmah';
            if (!active && current !== 'chokhmah' && PR.st !== 'print' && ![...OBJ.values()].some(r => r.state === 'free'))
                return;
            cam.position.copy(worldCamera.position).sub(W.position);
            cam.quaternion.copy(worldCamera.quaternion);
            cam.updateMatrixWorld(true);
            pl.x = cam.position.x;
            pl.z = cam.position.z;
            euler.setFromQuaternion(cam.quaternion, 'YXZ');
            pl.yaw = euler.y;
            if (!RM) {
                pend.rotation.y += dt * .4;
                wf.rotation.x += dt * .3;
                wf2.rotation.z -= dt * .5;
            }
            sun.position.set(Math.sin(time * .025 + .55) * 6, 4.7, -8);
            sun.target.position.set(0, 0, 0);
            if (PR.st === 'print') {
                printStep(dt);
                dispT += dt;
                if (dispT > .3) {
                    dispT = 0;
                    disp();
                }
            }
            else {
                AR.position.y += (BED + NOZ + .09 - AR.position.y) * Math.min(1, dt * 3);
                HD.position.x *= .95;
            }
            const attr = fl.geometry.attributes.position;
            attr.setXYZ(0, -.235, .4, -.1);
            attr.setXYZ(1, -.17, .49, -.05);
            attr.setXYZ(2, HD.position.x, AR.position.y + .03, AR.position.z + .04);
            attr.needsUpdate = true;
            if (held) {
                cam.getWorldDirection(D);
                const distance = inspecting ? .32 : .5, side = inspecting ? 0 : .12, lower = inspecting ? .04 : .15;
                held.g.position.set(cam.position.x + D.x * distance + Math.cos(pl.yaw) * side, cam.position.y + D.y * distance - lower - held.h / 2, cam.position.z + D.z * distance - Math.sin(pl.yaw) * side);
                held.g.rotation.set(0, pl.yaw + spin, 0);
                tgtI = target();
                ring.visible = allowed && !uiOpen;
                ring.position.set(tgtI.x, tgtI.y + .004, tgtI.z);
                ring.scale.setScalar(held.r + .02);
                ring.material.color.set(tgtI.ok ? '#7fe0a0' : '#ef5b5b');
            }
            else
                ring.visible = false;
            physics(dt);
            if (active && allowed && !uiOpen)
                aim();
            else
                aimT = null;
            $('#hint').textContent = allowed ? nearest() : '';
            const pill = $('#pill');
            pill.style.display = PR.st === 'idle' ? 'none' : 'block';
            pill.firstElementChild.textContent = PR.st === 'done' ? t('Ready to collect') : PR.name + ' · ' + Math.round(PR.t / PR.dur * 100) + '%';
            pill.lastElementChild.style.width = (PR.st === 'done' ? 100 : PR.t / PR.dur * 100) + '%';
            $('#hud').hidden = !allowed;
            $('#btns').hidden = !held && !aimT;
            for (const id of ['#bThrow', '#bTurn', '#bDrop', '#bInspect'])
                $(id).hidden = !held;
        }, renderEditor() { if (!ed.open)
            return false; EC.aspect = worldCamera.aspect; EC.updateProjectionMatrix(); EC.position.set(Math.sin(orb.yaw) * Math.cos(orb.pit) * orb.d, 1 + Math.sin(orb.pit) * orb.d, Math.cos(orb.yaw) * Math.cos(orb.pit) * orb.d); EC.lookAt(0, 1, 0); if (bh.visible)
            bh.update(); renderer.render(ES, EC); return true; },
        dispose() { if (disposed)
            return; save(); recoverHeld(); close(); disposed = true; clearTimeout(say.t); removers.splice(0).forEach(fn => fn()); const gs = new Set(), ms = new Set(), ts = new Set(); for (const root of [W, ES, portableRoot])
            root.traverse(o => { if (o.geometry)
                gs.add(o.geometry); if (o.material)
                for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
                    ms.add(m);
                    for (const v of Object.values(m))
                        if (v?.isTexture)
                            ts.add(v);
                } }); model.geometries.forEach(g => gs.delete(g)); gs.forEach(g => g.dispose()); ms.forEach(m => m.dispose()); ts.forEach(t => t.dispose()); sun.shadow.dispose(); model.dispose(); W.removeFromParent();W.clear(); ES.clear(); ui.replaceChildren(); for(const id of OBJ.keys())registry.remove(id); OBJ.clear(); geometryCache.clear(); portableRoot.removeFromParent(); }
    };
}
