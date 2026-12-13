import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as T from 'three';
const cache=new Map();
function load(path,parent=import.meta.url){const url=new URL(path,parent);if(!/\.ts$/.test(url.pathname))url.pathname+='.ts';if(cache.has(url.href))return cache.get(url.href);const exports={};cache.set(url.href,exports);new Function('require','exports',ts.transpileModule(readFileSync(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(id=>id==='three'?T:load(id,url),exports);return exports;}
const {islands,paths,routes,islandById,destinationFor,destinationLabel}=load('./topology');
const {boardingState}=load('./boarding');
const {createPassenger}=load('./passenger');
const {fastTravelDestination,readDiscovery}=load('./discovery');
const {PhysicalObjectRegistry}=load('./physical-objects');
// Independent transcription of Levi Figure 2, p.959; protects letter-to-edge mapping.
const expected={א:'chesed/gevurah',ב:'chesed/chokhmah',ג:'binah/gevurah',ד:'keter/tiferet',ה:'chokhmah/keter',ו:'binah/keter',ז:'chokhmah/gevurah',ח:'chesed/tiferet',ט:'chokhmah/tiferet',י:'netzach/tiferet',כ:'chesed/netzach',ל:'hod/yesod',מ:'hod/netzach',נ:'netzach/yesod',ס:'hod/tiferet',ע:'binah/tiferet',פ:'gevurah/hod',צ:'gevurah/tiferet',ק:'binah/chesed',ר:'tiferet/yesod',ש:'binah/chokhmah',ת:'malkhut/yesod'};
test('ten islands and exactly 22 unique Ari paths with complete letter metadata',()=>{
 assert.equal(islands.length,10);assert.equal(paths.length,22);assert.equal(routes.length,22);assert.equal(new Set(paths.map(p=>p.id)).size,22);const seen=new Set();
 for(const p of paths){assert.notEqual(p.from,p.to);assert.ok(islands.some(i=>i.id===p.from)&&islands.some(i=>i.id===p.to));const edge=[p.from,p.to].sort().join('/');assert.ok(!seen.has(edge));seen.add(edge);assert.equal(edge,expected[p.letter.hebrew]);assert.ok(p.letter.name);assert.equal(p.letter.category,'אמש'.includes(p.letter.hebrew)?'mother':'בגדכפרת'.includes(p.letter.hebrew)?'double':'simple');assert.equal(p.geometry.lift,undefined);assert.equal(p.geometry.bend,undefined);}
 assert.equal(new Set(paths.map(p=>p.letter.hebrew)).size,22);assert.equal(islandById('malkhut').connections.length,1);
 const reached=new Set(['malkhut']);for(let n=0;n<10;n++)for(const p of paths)if(reached.has(p.from)||reached.has(p.to)){reached.add(p.from);reached.add(p.to);}assert.equal(reached.size,10);
});
test('registry resolves both directions and localized destination names without prefixes',()=>{
 for(const p of paths)for(const from of [p.from,p.to]){const to=from===p.from?p.to:p.from;assert.equal(destinationFor(p,from),to);for(const locale of ['en','de','ru'])assert.equal(destinationLabel(p,from,locale),islandById(to).names[locale]);const unrelated=islands.find(i=>i.id!==p.from&&i.id!==p.to).id;assert.equal(destinationFor(p,unrelated),undefined);}
 assert.equal(destinationLabel(paths.find(p=>p.id==='tiferet-chesed'),'chesed','ru'),'Тиферет');
});
test('44 journeys retain held identity, reject duplicate starts, restore walking and arrive safely',()=>{
 const registry=new PhysicalObjectRegistry(),mesh=new T.Group();registry.register({version:1,id:'carried',type:'fixture',reconstruction:{parts:['original']},appearance:{color:'#abcdef'},origin:'chokhmah:creation-studio',island:'chokhmah',environment:'creation-studio',position:[270,0,-790],rotation:[0,0,0],scale:[1,1,1],capabilities:{pickup:true,rotate:true,throw:true},state:'placed',persistent:true},mesh);registry.pickup('carried');const saved=registry.snapshot();
 for(const r of routes)for(const from of [r.from,r.to]){const camera=new T.PerspectiveCamera();camera.position.copy(from===r.from?r.start:r.end);const boarding=boardingState({island:from,position:camera.position,owner:'walk',map:false,overview:false,airborne:false,ready:true});assert.equal(boarding.nearest.route.id,r.id);assert.ok(boarding.accepted);const passenger=createPassenger();assert.ok(passenger.start(boarding.nearest.route,from,camera));assert.equal(passenger.start(r,from,camera),false);assert.equal(boardingState({island:from,position:camera.position,owner:passenger.owner,map:false,overview:false,airborne:false,ready:true}).accepted,false);let arrived;for(let frame=0;frame<5000&&!arrived;frame++)arrived=passenger.update(.05,camera,false);assert.equal(arrived,destinationFor(r,from));assert.equal(passenger.owner,'walk');assert.equal(passenger.update(.05,camera,false),undefined);assert.equal(registry.held,'carried');assert.equal(registry.unload('carried'),false);registry.attach('carried',mesh);assert.equal(registry.get('carried').state,'held');assert.equal(registry.snapshot().objects.length,1);}
 assert.deepEqual(registry.snapshot(),saved);
});
test('physical connectivity does not unlock atlas destinations; busy and undiscovered travel remain restricted',()=>{
 const visited=readDiscovery(null);assert.deepEqual([...visited],['malkhut']);for(const i of islands){assert.equal(!!fastTravelDestination(i.id,visited,false),i.id==='malkhut');assert.equal(fastTravelDestination(i.id,new Set(islands.map(i=>i.id)),true),undefined);}assert.equal(visited.size,1);
});
test('atlas, world and boarding consume the shared registry; locale routes retain the scene',()=>{
 const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');for(const file of ['./TreeMap.vue','./world.ts','./boarding.ts','./lightstream.ts']){const source=read(file);assert.match(source,/\broutes\b/);assert.match(source,/from ['"]\.\/topology['"]/);}
 const vue=read('./TreePreview.client.vue');assert.match(vue,/await setLocale\(language\)/);assert.match(vue,/destinationLabel/);assert.ok(vue.indexOf('eligibility().accepted){board();return;}')<vue.indexOf('studio?.act()'),'station activation precedes held placement');assert.doesNotMatch(vue,/Lightstream ·|text\.ride\+' '/);assert.match(read('../../pages/arrival-lab-tree-preview.vue'),/key:'inner-world'/);assert.doesNotMatch(read('./TreeMap.vue'),/\.letter|\.hebrew/); // no extra Hebrew names or path metadata in atlas
});
test('world interaction boards before held placement, preserving Dune ownership',()=>{
 const vue=readFileSync(new URL('./TreePreview.client.vue',import.meta.url),'utf8'),source=vue.slice(vue.indexOf('function interact('),vue.indexOf('function homeRecovery('));
 // The actual component dispatch function with a held creation and eligible station.
 let boards=0,placements=0,dunePrompts=0;const no={value:false},world={home:{dune:{held:false}}};
 const scope={aim:{},updateAim:()=>{},fridge:{held:false,use:()=>{placements++;return true;}},camera:{},current:{value:'tiferet'},kitchen:{held:false,activate:()=>{placements++;return true;}},family:undefined,playgroundFree:()=>false,portalNear:no,studioModal:no,map:no,settings:no,overview:no,riding:no,inspection:no,activePerson:no,ready:{value:true},world,duneActions:{value:[]},toggleDune:()=>dunePrompts++,eligibility:()=>({accepted:true}),board:()=>boards++,studio:{act:()=>{placements++;return true;}}};
 const fn=new Function(...Object.keys(scope),`return (${source})`)(...Object.values(scope));fn();assert.equal(boards,1);assert.equal(placements,0);world.home.dune.held=true;fn();assert.equal(dunePrompts,1);assert.equal(boards,1);world.home.dune.held=false;
 scope.eligibility=()=>({accepted:false});new Function(...Object.keys(scope),`return (${source})`)(...Object.values(scope))();assert.equal(placements,1);scope.kitchen.held=true;new Function(...Object.keys(scope),`return (${source})`)(...Object.values(scope))();assert.equal(placements,2,'dish placement uses the same station-first dispatch');scope.kitchen.held=false;scope.fridge.held=true;new Function(...Object.keys(scope),`return (${source})`)(...Object.values(scope))();assert.equal(placements,3,'food placement uses the same station-first dispatch');
});
test('boarding mouths stay separate while straight routes may intersect',()=>{
 for(const island of islands){const anchors=Object.values(island.stations).map(p=>new T.Vector3(...p));for(let a=0;a<anchors.length;a++)for(let b=a+1;b<anchors.length;b++)assert.ok(anchors[a].distanceTo(anchors[b])>12,`${island.id}: distinct boarding regions`);}
 for(const r of routes)for(let j=0;j<=100;j++)assert.ok(r.curve.getPointAt(j/100).distanceTo(r.start.clone().lerp(r.end,j/100))<1e-8);
 const a=routes.find(r=>r.id==='chokhmah-gevurah'),b=routes.find(r=>r.id==='binah-chesed');
 let closest=Infinity;for(let i=0;i<=200;i++)for(let j=0;j<=200;j++)closest=Math.min(closest,a.curve.getPointAt(i/200).distanceTo(b.curve.getPointAt(j/200)));
 assert.ok(closest<3,'intentional intersection');
 const passenger=createPassenger(),camera=new T.PerspectiveCamera();camera.position.copy(a.start);passenger.start(a,a.from,camera);while(passenger.active&&passenger.progress<.6)passenger.update(.05,camera,false);assert.equal(passenger.route.id,a.id);assert.equal(passenger.start(b,b.from,camera),false);
});
