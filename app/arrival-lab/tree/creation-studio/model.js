import * as T from 'three';
import { validParts } from './state';
const PI = Math.PI, V3 = (x, y, z) => new T.Vector3(x, y, z);
export function createModelFactory() {
    const GC = {}, DEF = { cube: [.6, .6, .6], rcube: [.6, .6, .6], sphere: [.6, .6, .6], cyl: [.5, .6, .5], cone: [.5, .6, .5], torus: [.6, .6, .6], capsule: [.4, .4, .4], pyramid: [.6, .6, .6], eye: [.25, .25, .25], ear: [.25, .4, .12], wing: [.5, .5, .5], wheel: [.5, .5, .5], antenna: [.2, .5, .2], leg: [.22, .45, .22], arm: [.18, .4, .18], horn: [.18, .4, .18], star: [.35, .35, .35] };
    const AL = { leg: 'capsule', arm: 'capsule', ear: 'cone', horn: 'cone' };
    function geo(t) {
        t = AL[t] || t;
        if (GC[t])
            return GC[t];
        let g;
        if (t == 'cube')
            g = new T.BoxGeometry(1, 1, 1);
        else if (t == 'sphere')
            g = new T.SphereGeometry(.5, 24, 16);
        else if (t == 'cyl')
            g = new T.CylinderGeometry(.5, .5, 1, 24);
        else if (t == 'cone')
            g = new T.ConeGeometry(.5, 1, 24);
        else if (t == 'torus')
            g = new T.TorusGeometry(.38, .12, 12, 32);
        else if (t == 'star')
            g = new T.OctahedronGeometry(.5);
        else if (t == 'pyramid') {
            g = new T.ConeGeometry(.7, 1, 4);
            g.rotateY(PI / 4);
        }
        else if (t == 'wing') {
            g = new T.SphereGeometry(.5, 16, 10);
            g.scale(1.6, .12, .8);
        }
        else if (t == 'capsule') {
            const pts = [];
            for (let i = 0; i <= 8; i++) {
                const a = -PI / 2 + i / 8 * PI / 2;
                pts.push(V3(Math.cos(a) * .5, -.25 + Math.sin(a) * .5, 0));
            }
            for (let i = 0; i <= 8; i++) {
                const a = i / 8 * PI / 2;
                pts.push(V3(Math.cos(a) * .5, .25 + Math.sin(a) * .5, 0));
            }
            g = new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p.x, .0001), p.y)), 20);
        }
        else {
            g = new T.BoxGeometry(1, 1, 1, 6, 6, 6);
            const p = g.attributes.position, n = g.attributes.normal, v = V3(0, 0, 0), q = V3(0, 0, 0);
            for (let i = 0; i < p.count; i++) {
                v.fromBufferAttribute(p, i);
                q.set(...v.toArray().map(a => Math.max(-.36, Math.min(.36, a))));
                v.sub(q).normalize();
                n.setXYZ(i, v.x, v.y, v.z);
                p.setXYZ(i, q.x + v.x * .14, q.y + v.y * .14, q.z + v.z * .14);
            }
        }
        return GC[t] = g;
    }
    function mat(c, m, clip) { const o = { color: c, roughness: m == 'glossy' ? .15 : m == 'metal' ? .3 : m == 'glass' ? .08 : .75, metalness: m == 'metal' ? .9 : 0 }; if (m == 'glass') {
        o.transparent = true;
        o.opacity = .55;
    } const x = new T.MeshStandardMaterial(o); if (clip)
        x.clippingPlanes = clip; return x; }
    function mkPart(p, clip, i) {
        const g = new T.Group(), t = p.t, m1 = mat(p.c, p.m, clip);
        const add = (ge, x = 0, y = 0, z = 0, mm = m1) => { const o = new T.Mesh(ge, mm); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.pi = i; g.add(o); return o; };
        if (t == 'eye') {
            add(geo('sphere'));
            add(geo('sphere'), 0, 0, .34, mat('#111', 'glossy', clip)).scale.setScalar(.5);
        }
        else if (t == 'wheel') {
            const a = add(geo('cyl'), 0, 0, 0, mat('#33343a', 'matte', clip));
            a.rotation.z = PI / 2;
            a.scale.set(1, .4, 1);
            const b = add(geo('cyl'));
            b.rotation.z = PI / 2;
            b.scale.set(.55, .46, .55);
        }
        else if (t == 'antenna') {
            add(geo('cyl')).scale.set(.1, 1, .1);
            add(geo('sphere'), 0, .55, 0).scale.setScalar(.3);
        }
        else
            add(geo(t));
        g.position.set(...p.p);
        g.rotation.set(...p.r.map(d => d * PI / 180));
        g.scale.set(...p.s);
        return g;
    }
    function makeModel(parts, clip) { if (!validParts(parts))
        throw new Error('Invalid design'); const G = new T.Group(); parts.forEach((p, i) => G.add(mkPart(p, clip, i))); G.updateMatrixWorld(true); const b = new T.Box3().setFromObject(G), s = b.getSize(V3(0, 0, 0)), c = b.getCenter(V3(0, 0, 0)), k = .15 / Math.max(s.x, s.y, s.z, .01); G.scale.setScalar(k); G.position.set(-c.x * k, -b.min.y * k, -c.z * k); const o = new T.Group(); o.add(G); return { g: o, h: s.y * k, r: Math.max(s.x, s.z) * k / 2, sc: k }; }
    return { makeModel, mkPart, get geometries() { return Object.values(GC); }, dispose() { Object.values(GC).forEach(g => g.dispose()); } };
}
const PAL = ['#ef5b5b', '#f2a33a', '#f4d35e', '#7bc67e', '#3fb8af', '#4f9cf0', '#8a6cf0', '#e87fc1', '#f4efe6', '#8d8d92', '#3b3b40', '#9b6b43'];
const SH = [['cube', '▢', 'Cube'], ['rcube', '▣', 'Rounded'], ['sphere', '●', 'Sphere'], ['cyl', '▮', 'Cylinder'], ['cone', '▲', 'Cone'], ['torus', '◎', 'Torus'], ['capsule', '⬮', 'Capsule'], ['pyramid', '◭', 'Pyramid'], ['eye', '◉', 'Eye'], ['ear', '◖', 'Ear'], ['wing', '◗', 'Wing'], ['wheel', '⚙', 'Wheel'], ['antenna', 'ψ', 'Antenna'], ['leg', '▯', 'Leg'], ['arm', '▭', 'Arm'], ['horn', '⟁', 'Horn'], ['star', '✦', 'Star']];
const tp = a => a.map(([t, p, s, c, m, r]) => ({ t, p, s, r: r || [0, 0, 0], c, m: m || 'matte' }));
const TPL = { Robot: tp([['rcube', [0, 1, 0], [.9, 1, .6], '#4f9cf0'], ['rcube', [0, 1.75, 0], [.62, .5, .52], '#f4efe6', 'glossy'], ['eye', [-.16, 1.8, .26], [.16, .16, .16], '#ffffff'], ['eye', [.16, 1.8, .26], [.16, .16, .16], '#ffffff'], ['antenna', [0, 2.2, 0], [.2, .5, .2], '#f2a33a', 'metal'], ['arm', [-.62, 1.05, 0], [.2, .45, .2], '#8d8d92', 'metal'], ['arm', [.62, 1.05, 0], [.2, .45, .2], '#8d8d92', 'metal'], ['leg', [-.22, .3, 0], [.25, .4, .25], '#3b3b40'], ['leg', [.22, .3, 0], [.25, .4, .25], '#3b3b40'], ['cyl', [0, 1, .31], [.3, .04, .3], '#ef5b5b', 'glossy', [90, 0, 0]]]),
    Rocket: tp([['cyl', [0, 1.1, 0], [.7, 1.6, .7], '#f4efe6', 'glossy'], ['cone', [0, 2.2, 0], [.7, .7, .7], '#ef5b5b', 'glossy'], ['cone', [.5, .45, 0], [.25, .6, .1], '#ef5b5b'], ['cone', [-.5, .45, 0], [.25, .6, .1], '#ef5b5b'], ['cone', [0, .45, .5], [.1, .6, .25], '#ef5b5b'], ['sphere', [0, 1.4, .33], [.28, .28, .14], '#4f9cf0', 'glass'], ['cyl', [0, .25, 0], [.4, .2, .4], '#8d8d92', 'metal'], ['cone', [0, .05, 0], [.3, .35, .3], '#f2a33a', 'glossy', [180, 0, 0]]]),
    Animal: tp([['capsule', [0, .7, 0], [.5, .55, .5], '#f2a33a', 'matte', [0, 0, 90]], ['sphere', [.6, 1, 0], [.5, .5, .5], '#f2a33a'], ['ear', [.62, 1.33, .15], [.16, .25, .1], '#9b6b43'], ['ear', [.62, 1.33, -.15], [.16, .25, .1], '#9b6b43'], ['eye', [.82, 1.05, .12], [.1, .1, .1], '#ffffff'], ['eye', [.82, 1.05, -.12], [.1, .1, .1], '#ffffff'], ['leg', [.3, .3, .17], [.16, .3, .16], '#9b6b43'], ['leg', [.3, .3, -.17], [.16, .3, .16], '#9b6b43'], ['leg', [-.3, .3, .17], [.16, .3, .16], '#9b6b43'], ['leg', [-.3, .3, -.17], [.16, .3, .16], '#9b6b43'], ['capsule', [-.7, 1, 0], [.12, .4, .12], '#9b6b43', 'matte', [0, 0, 40]]]),
    Creature: tp([['sphere', [0, .8, 0], [.9, .9, .9], '#8a6cf0', 'glossy'], ['sphere', [0, 1.5, .3], [.55, .5, .5], '#8a6cf0', 'glossy'], ['horn', [-.18, 1.88, .28], [.12, .35, .12], '#f4d35e'], ['horn', [.18, 1.88, .28], [.12, .35, .12], '#f4d35e'], ['eye', [-.15, 1.55, .55], [.14, .14, .14], '#ffffff'], ['eye', [.15, 1.55, .55], [.14, .14, .14], '#ffffff'], ['wing', [-.8, 1.1, -.1], [.7, .7, .7], '#e87fc1', 'glass', [0, 0, 25]], ['wing', [.8, 1.1, -.1], [.7, .7, .7], '#e87fc1', 'glass', [0, 0, -25]], ['cone', [0, .5, -.7], [.3, .7, .3], '#8a6cf0', 'matte', [-70, 0, 0]], ['leg', [-.25, .2, .1], [.2, .25, .2], '#3b3b40'], ['leg', [.25, .2, .1], [.2, .25, .2], '#3b3b40']]),
    Structure: tp([['rcube', [0, .4, 0], [1.6, .8, 1.2], '#f4efe6'], ['pyramid', [0, 1.1, 0], [1.9, .7, 1.5], '#ef5b5b'], ['cyl', [1, .9, .3], [.5, 1.8, .5], '#9b6b43'], ['cone', [1, 2.1, .3], [.62, .6, .62], '#3fb8af'], ['cube', [0, .3, .61], [.3, .5, .04], '#6b4a30'], ['cube', [-.5, .5, .61], [.25, .25, .04], '#4f9cf0', 'glass']]),
    Sculpture: tp([['torus', [0, .8, 0], [1.4, 1.4, 1.4], '#f0b35e', 'metal', [90, 0, 0]], ['sphere', [0, .45, 0], [.7, .7, .7], '#4f9cf0', 'glossy'], ['sphere', [0, 1.1, 0], [.45, .45, .45], '#e87fc1', 'glossy'], ['star', [0, 1.6, 0], [.45, .45, .45], '#f4d35e', 'metal'], ['cone', [0, .15, 0], [1, .3, 1], '#3b3b40', 'matte', [180, 0, 0]]]) };
export { SH, TPL, PAL };
