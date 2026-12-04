import { OBB } from 'three/addons/math/OBB.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as T from 'three';
const cache = new Map();
function load(path, parent = import.meta.url) { const url = new URL(path, parent); if (!/\.(ts|js)$/.test(url.pathname))
    url.pathname += '.ts'; if (cache.has(url.href))
    return cache.get(url.href); const exports = {}; cache.set(url.href, exports); new Function('require', 'exports', ts.transpileModule(readFileSync(url, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(id => id === 'three' ? T : id === 'three/addons/math/OBB.js' ? {OBB} : load(id, url), exports); return exports; }
const { validParts, validateRecord, shapes } = load('./state.ts'), { createModelFactory, TPL, SH } = load('./model.js'), { studioCopy, studioText } = load('./copy.ts'), { createStudio } = load('./studio.js');
// Deliberately small DOM/canvas test doubles. These tests never launch a browser or create WebGL.
class Element {
    constructor(tag = 'div') { this.tagName = tag.toUpperCase(); this.children = []; this.dataset = new Proxy({}, { set(target,key,value) { if (/-[a-z]/.test(String(key))) throw new SyntaxError('Invalid DOMStringMap key'); target[key]=value; return true; } }); this.style = {}; this.hidden = false; this.value = ''; this.textContent = ''; this.attrs = {}; this.listeners = new Map(); this.classList = { add() { }, remove() { } }; this.clientWidth = 1000; this.clientHeight = 700; }
    set innerHTML(html) { this.children = []; for (const m of html.matchAll(/<([a-z]+)\b([^>]*)>/gi)) {
        const e = new Element(m[1]);
        for (const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) {
            e.setAttribute(a[1], a[2] || '');
            if (a[1] === 'value')
                e.value = a[2] || '';
            if (a[1] === 'hidden')
                e.hidden = true;
        }
        this.appendChild(e);
    } }
    get innerHTML() { return ''; }
    setAttribute(k, v) { this.attrs[k] = v; if (k.startsWith('data-'))
        this.dataset[k.slice(5)] = v; }
    getAttribute(k) { return this.attrs[k]; }
    hasAttribute(k) { return k in this.attrs; }
    appendChild(e) { e.parentElement = this; this.children.push(e); return e; }
    replaceChildren() { this.children = []; }
    get firstElementChild() { return this.children[0]; }
    get lastElementChild() { return this.children.at(-1); }
    querySelectorAll(selector) { const result = []; for (const s of selector.split(',')) {
        const chunks = s.trim().split(' ');
        if (chunks.length > 1) {
            for (const p of this.querySelectorAll(chunks[0]))
                result.push(...p.querySelectorAll(chunks.slice(1).join(' ')));
            continue;
        }
        const match = e => s.startsWith('#') ? e.attrs.id === s.slice(1) : s.startsWith('[') ? e.hasAttribute(s.slice(1, -1)) : e.tagName === s.toUpperCase();
        const walk = e => { for (const child of e.children) {
            if (match(child))
                result.push(child);
            walk(child);
        } };
        walk(this);
    } return [...new Set(result)]; }
    querySelector(s) { return this.querySelectorAll(s)[0] || null; }
    closest(s) { return s === this.tagName.toLowerCase() ? this : this.parentElement?.closest(s); }
    addEventListener(k, h) { if (!this.listeners.has(k))
        this.listeners.set(k, new Set()); this.listeners.get(k).add(h); }
    removeEventListener(k, h) { this.listeners.get(k)?.delete(h); }
    dispatch(k, e) { for (const h of this.listeners.get(k) || [])
        h(e); }
    focus() { }
    select() { }
    setPointerCapture() { }
    getBoundingClientRect() { return { left: 0, top: 0, width: 1000, height: 700 }; }
    getContext() { return new Proxy({ createRadialGradient: () => ({ addColorStop() { } }) }, { get: (target, key) => target[key] || (() => { }), set: (target, key, value) => (target[key] = value, true) }); }
}
const storage = new Map();
globalThis.localStorage = { getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, v) };
globalThis.window = new Element();
globalThis.document = { createElement: t => new Element(t), createTreeWalker: () => ({ nextNode: () => null }), pointerLockElement: null, exitPointerLock() { } };
function setup(extra={}) { const ui = new Element(); ui.innerHTML = readFileSync(new URL('./studio-ui.html', import.meta.url), 'utf8'); ui.querySelector('#pill').innerHTML = '<span></span><i></i>'; const scene = new T.Scene(), camera = new T.PerspectiveCamera(), light = new T.HemisphereLight('#fff', '#222', 2.7); scene.add(light); const canvas = new Element('canvas'), renderer = { domElement: canvas, shadowMap: { enabled: false, type: T.BasicShadowMap }, localClippingEnabled: false, toneMappingExposure: 1.2, render() { } }; const events = [], modals = []; let locale = 'en'; const studio = createStudio(scene, camera, renderer, ui, { ...extra, locale: () => locale, modal: open => modals.push(open), event: type => events.push(type) }); const update = (dt = .05, id = 'chokhmah') => studio.update(dt, 0, id, false); const view = (x, y, z, tx, ty, tz) => { camera.position.set(x + 270, y + .13, z - 804); camera.lookAt(tx + 270, ty + .13, tz - 804); update(); }; const desk = () => { view(-2.4, 1.65, -1.2, -2.4, .95, -2.7); assert.equal(studio.act(), true); assert.equal(studio.editor, true); }; const template = (name = 'Robot') => ui.querySelector('#etpl').onchange({ target: { value: name } }); const print = () => ui.querySelector('#eprint').onclick(); return { studio, ui, scene, camera, renderer, canvas, light, events, modals, update, view, desk, template, print, setLocale: l => locale = l }; }
test('all 17 reference components and six editable templates construct finite, grounded 15 cm models', () => { assert.equal(shapes.length, 17); assert.equal(SH.length, 17); assert.equal(Object.keys(TPL).length, 6); const factory = createModelFactory(); for (const parts of [...Object.values(TPL), ...shapes.map(t => [{ t, p: [0, 1, 0], r: [30, 45, 15], s: [.4, .5, .3], c: '#aabbcc', m: 'metal' }])]) {
    assert.ok(validParts(parts));
    const model = factory.makeModel(parts), bounds = new T.Box3().setFromObject(model.g), size = bounds.getSize(new T.Vector3());
    assert.ok(Math.abs(Math.max(size.x, size.y, size.z) - .15) < 1e-6);
    assert.ok(Math.abs(bounds.min.y) < 1e-6);
    assert.ok(Number.isFinite(model.r));
    model.g.traverse(o => o.material?.dispose());
} assert.throws(() => factory.makeModel([])); factory.dispose(); });
test('registry rejects malformed values, unsupported environments, unsafe transforms and excessive designs', () => { const record = { id: 'stable', name: 'My Robot', env: 'chokhmah', design: { parts: TPL.Robot }, pos: [1, 0, 2], state: 'held', rotY: 1 }; const valid = validateRecord(record); assert.equal(valid.state, 'placed'); assert.equal(valid.id, 'stable'); assert.equal(validateRecord(JSON.parse(JSON.stringify(valid))).name, 'My Robot'); for (const patch of [{ env: 'bad' }, { id: {} }, { name: 2 }, { pos: [NaN, 0, 0] }, { pos: [0, Infinity, 0] }, { rotY: NaN }, { state: 'missing' }, { version: 7 }, { design: { parts: [{ ...TPL.Robot[0], t: 'constructor' }] } }, { design: { parts: Array(257).fill(TPL.Robot[0]) } }, { design: { parts: [{ ...TPL.Robot[0], s: [0, 1, 1] }] } }, { design: { parts: [{ ...TPL.Robot[0], c: 'url(evil)' }] } }])
    assert.equal(validateRecord({ ...record, ...patch }), undefined); assert.notEqual(validateRecord({ ...record, id: undefined }).id, validateRecord({ ...record, id: undefined }).id); });
test('editor transformations, individual materials, duplicate/delete and undo/redo feed the same print design', () => { storage.clear(); const h = setup(); h.desk(); h.ui.querySelector('#shapes').onclick({ target: { closest: () => ({ dataset: { t: 'sphere' } }) } }); h.ui.querySelector('#emat').onchange({ target: { value: 'metal' } }); h.ui.querySelector('#sl').dispatch('input', { target: { dataset: { i: '0' }, value: '1.25' } }); h.ui.querySelector('#sl').dispatch('change', {}); h.ui.querySelector('#dup').onclick(); h.ui.querySelector('#del').onclick(); h.ui.querySelector('#eu').onclick(); h.ui.querySelector('#er').onclick(); h.ui.querySelector('#ename').value = 'Original sphere'; h.print(); const job = JSON.parse(storage.get('tree.creations.v1')).job; assert.equal(job.parts.length, 1); assert.equal(job.parts[0].p[0], 1.25); assert.equal(job.parts[0].m, 'metal'); assert.equal(job.name, 'Original sphere'); h.studio.dispose(); });
test('printer prevents overlapping jobs, reveals clipped geometry, completes on its bed, and collects exactly once', () => { storage.clear(); const h = setup(); h.desk(); h.template(); h.ui.querySelector('#ename').value = 'First'; h.print(); assert.equal(h.studio.printer, 'print'); h.print(); assert.equal(h.events.filter(e => e === 'print-start').length, 1); let clipped = false; h.studio.root.traverse(o => { if (o.material?.clippingPlanes?.length)
    clipped = true; }); assert.ok(clipped); for (let n = 0; n < 600; n++)
    h.update(); assert.equal(h.studio.printer, 'done'); assert.equal(h.studio.count, 1); assert.equal(h.events.filter(e => e === 'print-complete').length, 1); const object = []; h.studio.root.traverse(o => { if (o.userData.id)
    object.push(o); }); assert.equal(object.length, 1); assert.ok(Math.abs(object[0].getWorldPosition(new T.Vector3()).y - (.13 + .988)) < 1e-6); h.view(2.5, 1.65, -1.6, 2.5, 1.04, -2.6); assert.equal(h.studio.act(), true); assert.equal(h.studio.held, true); assert.equal(h.studio.printer, 'idle'); assert.equal(h.studio.count, 1); h.view(0, 1.65, 2.1, 0, 0, 1.1); h.update(); const rotation = object[0].quaternion.clone(); h.view(0, 1.65, 2.1, 1, 0, 1.1); assert.notDeepEqual(object[0].quaternion.toArray(), rotation.toArray()); h.view(0, 1.65, 2.1, 1.5, 0, 2.1); h.studio.act(); assert.equal(h.studio.held, false); assert.equal(h.events.filter(e => e === 'place').length, 1); h.studio.dispose(); });
test('reload restores completed prints and interrupted jobs; held objects retain identity through environment transitions and recover on reload', () => { storage.clear(); let h = setup(); h.desk(); h.template('Rocket'); h.print(); h.update(); h.studio.dispose(); h = setup(); assert.equal(h.studio.printer, 'print'); for (let n = 0; n < 600; n++)
    h.update(); h.studio.dispose(); h = setup(); assert.equal(h.studio.printer, 'done'); assert.equal(h.studio.count, 1); h.view(2.5, 1.65, -1.6, 2.5, 1.04, -2.6); h.studio.act(); assert.equal(h.studio.held, true); h.update(.05, 'tiferet'); assert.equal(h.studio.held, true); assert.equal(h.studio.count, 1); const saved = JSON.parse(storage.get('tree.creations.v1')); assert.equal(saved.objects[0].state, 'placed'); assert.ok(saved.objects[0].pos.every(Number.isFinite)); h.studio.dispose(); });
test('throwing uses gravity, settles on valid support and remains collectible', () => { storage.clear(); const h = setup(); h.desk(); h.template(); h.print(); for (let n = 0; n < 600; n++)
    h.update(); h.view(2.5, 1.65, -1.6, 2.5, 1.04, -2.6); h.studio.act(); h.view(0, 1.65, 2.1, 0, 1, 0); assert.equal(h.studio.key({ code: 'KeyF', target: {} }), true); assert.equal(h.studio.held, false); for (let n = 0; n < 120; n++)
    h.update(); const saved = JSON.parse(storage.get('tree.creations.v1')); assert.equal(saved.objects.length, 1); assert.equal(saved.objects[0].state, 'placed'); assert.ok(h.events.includes('impact')); h.studio.dispose(); });
test('collision preserves a human-size entrance, blocks walls and furniture, and restores renderer and resources', () => { storage.clear(); const h = setup(), offset = h.studio.root.position.clone(), point = (x, z) => new T.Vector3(x, 1.65, z).add(offset); assert.equal(h.studio.canWalk(point(0, 3.2)), true); assert.equal(h.studio.canWalk(point(2, 3.2)), false); assert.equal(h.studio.canWalk(point(4, 0)), false); assert.equal(h.studio.canWalk(point(2.5, -2.6)), false); h.view(0, 1.65, 2, 0, 1, 0); assert.equal(h.renderer.shadowMap.enabled, false); assert.equal(h.light.intensity, 2.7); assert.equal(h.renderer.toneMappingExposure, 1.2); h.update(.05, 'tiferet'); assert.equal(h.renderer.shadowMap.enabled, false); assert.equal(h.light.intensity, 2.7); let geometries = 0, textures = 0; h.studio.root.traverse(o => { o.geometry?.addEventListener('dispose', () => geometries++); o.material?.map?.addEventListener('dispose', () => textures++); }); h.studio.dispose(); assert.ok(geometries > 150); assert.ok(textures >= 3); assert.equal(h.canvas.listeners.get('pointerdown').size, 0); assert.equal(h.studio.root.parent, null); const count = geometries; h.studio.dispose(); assert.equal(geometries, count); });
test('three locales cover matching shape/template/material/action keys; user names remain serializable verbatim', () => { const base = Object.keys(studioCopy.en).sort(); for (const l of ['en', 'de', 'ru']) {
    assert.deepEqual(Object.keys(studioCopy[l]).sort(), base);
    for (const v of Object.values(studioCopy[l]))
        assert.ok(v.length);
    for (const [, , name] of SH)
        assert.ok(studioCopy[l][name]);
    for (const name of Object.keys(TPL))
        assert.ok(studioCopy[l][name]);
} assert.equal(studioText('de', 'Print'), 'Drucken'); assert.equal(studioText('ru', 'Print'), 'Печать'); });
test('placement rejects the wall, allows a gallery shelf and restores the same location after reload', () => { storage.clear(); let h = setup(); h.desk(); h.template(); h.print(); for (let n = 0; n < 600; n++)
    h.update(); h.view(2.5, 1.65, -1.6, 2.5, 1.04, -2.6); h.studio.act(); h.view(2.8, 1.65, -1.6, 4.2, 1, -1.6); h.studio.act(); assert.equal(h.studio.held, true, 'invalid placement must keep ownership'); h.view(2.8, 1.65, 0, 3.8, 1.05, 0); h.studio.act(); assert.equal(h.studio.held, false); const saved = JSON.parse(storage.get('tree.creations.v1')).objects[0]; assert.equal(saved.pos[1], 1.05); assert.ok(saved.pos[0] > 3.6); h.studio.dispose(); h = setup(); h.ui.querySelector('#cexp').onclick(); const restored = JSON.parse(h.ui.querySelector('#cta').value)[0]; assert.ok(restored.pos.every((n,i)=>Math.abs(n-saved.pos[i])<1e-9)); assert.equal(restored.id, saved.id); h.studio.dispose(); });
test('collection validates imports before mutation, preserves unique IDs and names, brings safely and deletes', () => { storage.clear(); const h = setup(); h.view(0, 1.65, 2.4, 0, 0, 0); h.ui.querySelector('#bcol').onclick(); const field = h.ui.querySelector('#cta'), record = { id: 'imported', name: 'Robot is my name', env: 'chokhmah', design: { parts: TPL.Robot }, pos: [1, 0, 2], state: 'placed' }; field.value = JSON.stringify(record); h.ui.querySelector('#cimp').onclick(); assert.equal(h.studio.count, 1); field.value = JSON.stringify(record); h.ui.querySelector('#cimp').onclick(); assert.equal(h.studio.count, 2); field.value = JSON.stringify([record, { ...record, env: 'fake' }]); h.ui.querySelector('#cimp').onclick(); assert.equal(h.studio.count, 2); h.ui.querySelector('#cexp').onclick(); const exported = JSON.parse(field.value); assert.equal(new Set(exported.map(r => r.id)).size, 2); const row = h.ui.querySelector('#list').children[0]; row.children[0].value = 'Кот с крыльями'; row.children[0].onchange(); h.setLocale('de'); h.update(); assert.equal(row.children[0].value, 'Кот с крыльями'); row.children[1].onclick(); assert.equal(h.studio.modal, false); const saved = JSON.parse(storage.get('tree.creations.v1')).objects[0]; assert.ok(Math.hypot(saved.pos[0], saved.pos[2] - 2.4) <= 2.1); h.ui.querySelector('#bcol').onclick(); h.ui.querySelector('#list').children[0].children[2].onclick(); assert.equal(h.studio.count, 1); h.studio.dispose(); });
test('input ownership gates studio actions under other world panels and never mutates the world camera', () => { storage.clear(); const h = setup(); h.view(-2.4, 1.65, -1.2, -2.4, .95, -2.7); const before = h.camera.matrixWorld.clone(), orientation = h.camera.quaternion.clone(); h.studio.update(.05, 1, 'chokhmah', false, false); assert.equal(h.studio.key({ code: 'KeyC', target: {} }), false); assert.equal(h.studio.act(), false); assert.equal(h.studio.modal, false); assert.deepEqual(h.camera.quaternion.toArray(), orientation.toArray()); assert.deepEqual(h.camera.matrixWorld.toArray(), before.toArray()); h.studio.update(.05, 1, 'chokhmah', false, true); h.studio.act(); assert.equal(h.studio.modal, true); assert.equal(h.modals.at(-1), true); h.studio.key({ code: 'Escape', target: {} }); assert.equal(h.modals.at(-1), false); h.studio.dispose(); });
test('shared registry preserves foreign island records without claiming cross-island scene transport', () => {
    storage.clear();
    storage.set('tree.creations.v1', JSON.stringify({ version: 1, objects: [{ id: 'foreign', name: 'Portable later', env: 'tiferet', design: { parts: TPL.Robot }, pos: [1, 0, 2], state: 'placed' }] }));
    const h = setup();
    assert.equal(h.studio.count, 0);
    h.studio.dispose();
    const saved = JSON.parse(storage.get('tree.creations.v1'));
    assert.equal(saved.objects[0].id, 'foreign');
    assert.equal(saved.objects[0].env, 'tiferet');
    assert.equal(saved.objects.length, 1);
});
test('opaque walls and glazing prevent opening the workstation through the building exterior', () => {
    storage.clear();
    const h = setup();
    h.view(-2.4, 1.65, -3.8, -2.4, .95, -2.7);
    assert.equal(h.studio.act(), false);
    assert.equal(h.studio.editor, false);
    h.studio.dispose();
});

test('doorway crossing preserves global renderer, global lights and all local lamp states',()=>{
 storage.clear();const h=setup(),before={exposure:h.renderer.toneMappingExposure,shadows:h.renderer.shadowMap.enabled,type:h.renderer.shadowMap.type,fill:h.light.intensity};
 const lamps=[];h.studio.root.traverse(o=>{if(o.isPointLight)lamps.push({light:o,intensity:o.intensity,visible:o.visible});});
 for(const z of [6,3.4,3.1,2.8,1,3.4,6]){
  h.view(0,1.65,z,0,1,0);
  assert.deepEqual({exposure:h.renderer.toneMappingExposure,shadows:h.renderer.shadowMap.enabled,type:h.renderer.shadowMap.type,fill:h.light.intensity},before);
  for(const {light,intensity,visible} of lamps){assert.equal(light.intensity,intensity);assert.equal(light.visible,visible);}
 }
 h.studio.dispose();
});

test('world carrying crosses the Studio threshold, keeps the exact mesh and survives island visibility changes',()=>{
 storage.clear();const h=setup();h.desk();h.template('Rocket');h.print();for(let i=0;i<600;i++)h.update();
 h.view(2.5,1.65,-1.6,2.5,1.04,-2.6);h.studio.act();const id=h.studio.registry.held;
 const mesh=h.scene.getObjectByProperty('userData',{}) || h.scene.children.find(g=>g.name==='World physical objects').children.find(g=>g.userData.id===id);
 const uuid=mesh.uuid;const geometries=[];mesh.traverse(o=>{if(o.geometry)geometries.push(o.geometry.uuid)});
 h.view(0,1.65,7,1,1,7);assert.equal(h.studio.held,true);assert.equal(mesh.visible,true);assert.equal(mesh.parent.visible,true);
 h.update(.05,'tiferet');assert.equal(h.studio.registry.held,id);assert.equal(mesh.visible,true);assert.equal(mesh.uuid,uuid);
 assert.equal(h.studio.registry.unload(id),false);const after=[];mesh.traverse(o=>{if(o.geometry)after.push(o.geometry.uuid)});assert.deepEqual(after,geometries);
 h.studio.dispose();assert.equal(mesh.parent,null);const restored=setup();assert.equal(restored.studio.count,1);assert.equal(restored.studio.held,false);assert.equal(restored.studio.registry.snapshot().objects[0].id,id);restored.studio.dispose();
});

test('destination placement persists the complete design and restores exactly once after island unload/reload',()=>{
 storage.clear();let h=setup({placement:()=>({position:new T.Vector3(1,.8,-370),environment:'tiferet-house'})});h.desk();h.template('Robot');h.print();for(let i=0;i<600;i++)h.update();h.view(2.5,1.65,-1.6,2.5,1.04,-2.6);h.studio.act();const id=h.studio.registry.held;
 h.camera.position.set(1,1.65,-368);h.camera.lookAt(1,.8,-370);h.update(.05,'tiferet');assert.equal(h.studio.act(),true);assert.equal(h.studio.held,false);const saved=JSON.parse(storage.get('tree.creations.v1')).objects[0];assert.equal(saved.world.island,'tiferet');assert.equal(saved.id,id);assert.deepEqual(saved.design.parts,TPL.Robot);
 h.studio.dispose();h=setup();h.update(.05,'chokhmah');let mesh=h.scene.children.find(g=>g.name==='World physical objects').children.find(o=>o.userData.id===id);assert.equal(mesh.visible,false);h.update(.05,'tiferet');assert.equal(mesh.visible,true);assert.ok(mesh.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(1,.8,-370))<1e-8);assert.equal(h.studio.count,1);assert.equal(h.studio.registry.snapshot().objects[0].id,id);h.studio.dispose();
});
test('Studio repeated primitives share geometry without sharing object transforms',t=>{
 storage.clear();const h=setup(),geometries=new Set(),meshes=[];h.studio.root.traverse(o=>{if(o.isMesh){meshes.push(o);geometries.add(o.geometry)}});const shared=meshes.find((o,i)=>meshes.some((p,j)=>j!==i&&p.geometry===o.geometry));assert.ok(shared);assert.ok(geometries.size<meshes.length);t.diagnostic(`Studio meshes=${meshes.length}, unique geometries=${geometries.size}`);h.studio.dispose();
});
test('invalid saved extensions keep a pre-migration backup and duplicate saved IDs do not create copies',()=>{
 storage.clear();const value={id:'duplicate',env:'chokhmah',design:{parts:TPL.Robot},pos:[0,0,2]};const original=JSON.stringify({version:1,objects:[value,value,{...value,id:'invalid',world:{version:999}}]});storage.set('tree.creations.v1',original);const h=setup();assert.equal(h.studio.count,1);assert.equal(storage.get('tree.creations.pre-world.v1'),original);h.studio.dispose();assert.equal(storage.get('tree.creations.pre-world.v1'),original);
});
test('world throw settles at destination and out-of-bounds throws recover without losing identity',()=>{
 storage.clear();const {createObjectPlacement}=load('../object-placement.ts');const floor=new T.Mesh(new T.BoxGeometry(20,.2,20));floor.position.set(0,-.2,-370);floor.updateMatrixWorld(true);const h=setup({placement:createObjectPlacement([floor])});h.desk();h.template();h.print();for(let i=0;i<600;i++)h.update();h.view(2.5,1.65,-1.6,2.5,1.04,-2.6);h.studio.act();const id=h.studio.registry.held;
 h.camera.position.set(0,1.65,-368);h.camera.lookAt(0,1,-370);h.update(.05,'tiferet');h.studio.key({code:'KeyF',target:{}});for(let i=0;i<100;i++)h.update(.05,'tiferet');let data=h.studio.registry.get(id);assert.equal(data.state,'placed');assert.equal(data.island,'tiferet');assert.ok(Math.abs(data.position[1]+.1)<1e-6);
 const mesh=h.scene.children.find(g=>g.name==='World physical objects').children.find(o=>o.userData.id===id);h.camera.position.copy(mesh.getWorldPosition(new T.Vector3())).add(new T.Vector3(0,1.65,1.2));h.camera.lookAt(mesh.getWorldPosition(new T.Vector3()));h.update(.05,'tiferet');assert.equal(h.studio.act(),true);assert.equal(h.studio.held,true);h.camera.position.set(1000,1.65,1000);h.update(.05,'tiferet');h.studio.key({code:'KeyF',target:{}});h.update(.05,'tiferet');assert.equal(h.studio.registry.get(id).state,'placed');assert.deepEqual(h.studio.registry.get(id).position,data.position);assert.equal(h.studio.count,1);h.studio.dispose();
});
