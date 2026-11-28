<script setup lang="ts">
import * as T from 'three';
import {createJump} from '../jumping';
import {boardingState,acceptsWorldKey} from './boarding';
import {createLook} from '../camera';
import {createArrivalDiagnostics} from '../performance';
import {islands,islandById,routes,onGround,type IslandId,type Locale} from './topology';
import {createTreeWorld} from './world';
import {createFirmament} from './firmament';
import {createPassenger} from './passenger';
import {copy} from './copy';
const {locale}=useI18n(),localPath=useLocalePath();
const lang=computed<Locale>(()=>locale.value==='de'?'de':locale.value==='ru'?'ru':'en'),text=computed(()=>copy[lang.value]);
const host=ref<HTMLDivElement>(),failed=ref(false),ready=ref(false),map=ref(false),overview=ref(false),reduced=ref(false),current=ref<IslandId>('malkhut'),visited=ref(new Set<IslandId>(['malkhut'])),near=ref(''),riding=ref(false),destination=ref<IslandId>(),marker=ref({x:50,y:92});
const currentIsland=computed(()=>islandById(current.value));
const connections=computed(()=>routes.filter(r=>r.from===current.value||r.to===current.value));
const neighbor=(r:typeof routes[number])=>islandById(r.from===current.value?r.to:r.from);
let renderer:T.WebGLRenderer|undefined,camera:T.PerspectiveCamera,look:ReturnType<typeof createLook>|undefined,world:ReturnType<typeof createTreeWorld>|undefined,firmament:ReturnType<typeof createFirmament>|undefined,diagnostics:ReturnType<typeof createArrivalDiagnostics>|undefined;
let jump=createJump([]);
const stationLabels=ref<{id:string;name:string;x:number;y:number}[]>([]);
const debug=ref(false),debugState=ref({island:'malkhut',station:'',destination:'',distance:0,accepted:false,reason:'not-ready',owner:'walk',route:'',progress:0});
const passenger=createPassenger();const removers:(()=>void)[]=[];let raf=0,previous=0,elapsed=0,resize:ResizeObserver|undefined,media:MediaQueryList|undefined;const saved=new T.Vector3();let savedRotation=new T.Quaternion();
function syncLook(){const e=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');look?.restore(e.y,e.x);look?.stop();}
function eligibility(){return boardingState({island:current.value,position:camera.position,owner:passenger.owner,map:map.value,overview:overview.value,airborne:jump.airborne,ready:ready.value,editing:!acceptsWorldKey(document.activeElement)});}
function board(){if(!ready.value)return;const state=eligibility();if(!state.accepted||!state.nearest)return;if(passenger.start(state.nearest.route,current.value,camera)){jump.reset();look?.setEnabled(false);riding.value=true;destination.value=passenger.destination;near.value='';renderer?.domElement.focus({preventScroll:true});}}
function requestJump(){if(ready.value&&!passenger.active&&!map.value&&!overview.value)jump.request();}
function recover(){if(!ready.value)return;passenger.cancel();jump.reset();riding.value=false;destination.value=undefined;overview.value=false;map.value=false;current.value='malkhut';camera.position.set(...islandById('malkhut').spawn);camera.lookAt(0,3.4,299.4);syncLook();look?.setEnabled(true);renderer?.domElement.focus({preventScroll:true});}
function toggleMap(){map.value=!map.value;if(!riding.value&&!overview.value)look?.setEnabled(!map.value);if(map.value)nextTick(()=>host.value?.querySelector<HTMLButtonElement>('.map-close')?.focus());else renderer?.domElement.focus();}
function toggleOverview(){if(riding.value)return;overview.value=!overview.value;if(overview.value){saved.copy(camera.position);savedRotation.copy(camera.quaternion);camera.position.set(0,1450,650);camera.lookAt(0,0,-340);look?.setEnabled(false);}else{camera.position.copy(saved);camera.quaternion.copy(savedRotation);syncLook();look?.setEnabled(!map.value);renderer?.domElement.focus({preventScroll:true});}}
function key(e:KeyboardEvent){
 if(e.code==='Escape'&&map.value){e.preventDefault();e.stopPropagation();toggleMap();return;}
 if(e.code==='KeyE'&&acceptsWorldKey(e.target)){e.preventDefault();if(!e.repeat)board();return;}
 if(e.code==='Space'&&acceptsWorldKey(e.target)&&!(e.target as HTMLElement)?.closest('button,a')){e.preventDefault();if(!e.repeat)requestJump();return;}
 if(e.defaultPrevented)return;if((e.target as HTMLElement)?.closest('input,select,button,a'))return;if(e.code==='KeyM'){e.preventDefault();toggleMap();}}
function motionChange(){reduced.value=!!media?.matches;}
onMounted(()=>{
 try{
 const scene=new T.Scene();camera=new T.PerspectiveCamera(62,1,.1,11000);camera.position.set(...currentIsland.value.spawn);camera.lookAt(0,3.4,299.4);
 renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label',text.value.help);host.value!.prepend(canvas);
 let dragging=false,lastX=0,lastY=0;
 const down=(e:PointerEvent)=>{if(!passenger.active||map.value)return;dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);};
 const move=(e:PointerEvent)=>{if(!dragging||!passenger.active||map.value)return;passenger.look(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY;};
 const up=()=>{dragging=false;};
 for(const [name,handler] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up]] as const){canvas.addEventListener(name,handler as EventListener);removers.push(()=>canvas.removeEventListener(name,handler as EventListener));}
 scene.add(new T.HemisphereLight('#e7f5ff','#77715d',2.7));const sun=new T.DirectionalLight('#fff1d6',2.5);sun.position.set(-250,600,150);scene.add(sun);
 world=createTreeWorld(scene);jump=createJump(world.jumpSolids);firmament=createFirmament(scene);
 debug.value=new URLSearchParams(location.search).has('diagnostics');
 if(debug.value){diagnostics=createArrivalDiagnostics(renderer);diagnostics.observeZones(()=>({world:'tree-preview',current:current.value,owner:passenger.owner,activity:world?.activity()}));}
 look=createLook(camera,canvas,{activate:(_x,_y,_locked,direct)=>{if(direct)board();},hover:()=>{},escape:()=>toggleMap(),manual:()=>{},jump:requestJump});syncLook();
 media=matchMedia('(prefers-reduced-motion: reduce)');motionChange();media.addEventListener('change',motionChange);
 resize=new ResizeObserver(()=>{if(!host.value||!renderer)return;const w=host.value.clientWidth,h=host.value.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();});resize.observe(host.value!);
 window.addEventListener('keydown',key,true);ready.value=true;
 const frame=(now:number)=>{
 raf=requestAnimationFrame(frame);const dt=Math.min(.05,previous?(now-previous)/1000:0);previous=now;if(document.hidden){diagnostics?.reset();return;}elapsed+=dt;diagnostics?.beginFrame(now);diagnostics?.phase('movement');
 if(passenger.active){const arrived=passenger.update(dt,camera,reduced.value);if(arrived){jump.reset();current.value=arrived;visited.value=new Set([...visited.value,arrived]);riding.value=false;destination.value=undefined;syncLook();look?.setEnabled(!map.value);if(!map.value)renderer?.domElement.focus({preventScroll:true});}}
 else if(!map.value&&!overview.value){look!.update(dt,reduced.value);const delta=look!.movement(dt,jump.airborne).delta;const next=camera.position.clone().add(delta);if(onGround(currentIsland.value,next,2)&&world!.canWalk(next)){camera.position.copy(next);}
 jump.update(dt,camera.position,1.65,true);
 }
 if(!overview.value)marker.value={x:50+camera.position.x/8,y:8+(camera.position.z+1000)/16};const state=eligibility();near.value=state.accepted?state.nearest!.route.id:'';
 if(debug.value)debugState.value={island:current.value,station:state.nearest?.route.id||'',destination:state.destination||'',distance:state.nearest?.distance||0,accepted:state.accepted,reason:state.reason,owner:passenger.owner,route:passenger.route?.id||'',progress:passenger.progress};
 if(!overview.value&&!riding.value){camera.updateMatrixWorld();stationLabels.value=connections.value.flatMap(r=>{const point=new T.Vector3(...currentIsland.value.stations[r.id]!).add(new T.Vector3(0,7,0));if(point.distanceTo(camera.position)>110)return [];point.project(camera);return point.z<1&&point.z>-1&&Math.abs(point.x)<.95&&Math.abs(point.y)<.9?[{id:r.id,name:neighbor(r).names[lang.value],x:(point.x+1)*50,y:(1-point.y)*50}]:[];});}else stationLabels.value=[];
 diagnostics?.phase('transport');world!.update(elapsed,current.value,camera.position,passenger.route?.id,passenger.destination,reduced.value,passenger.progress);diagnostics?.phase('atmosphere');firmament!.update(elapsed,reduced.value,camera.position);renderer!.render(scene,camera);diagnostics?.endFrame(now,'tree-preview');
 };raf=requestAnimationFrame(frame);
 }catch(error){failed.value=true;console.error('Tree preview initialization failed',error);cleanup();}
});
function cleanup(){cancelAnimationFrame(raf);removers.splice(0).forEach(remove=>remove());resize?.disconnect();window.removeEventListener('keydown',key,true);media?.removeEventListener('change',motionChange);look?.dispose();passenger.cancel();diagnostics?.dispose();world?.dispose();firmament?.dispose();renderer?.dispose();renderer?.domElement.remove();}
onBeforeUnmount(cleanup);
</script>
<template>
 <main ref="host" class="tree-preview">
  <div v-for="label in stationLabels" :key="label.id" class="station-label" :style="{left:label.x+'%',top:label.y+'%'}">Lightstream · {{ label.name }}</div>
  <header><div class="eyebrow">{{ text.subtitle }}</div><h1>{{ text.title }}</h1><p>{{ currentIsland.names[lang] }} <bdi lang="he" dir="rtl">{{ currentIsland.hebrew }}</bdi> · {{ currentIsland.descriptions[lang] }}</p></header>
  <nav><button :disabled="!ready" @click="toggleMap">{{ text.map }} · M</button><button :disabled="!ready || riding" @click="toggleOverview">{{ overview ? text.resume : text.overview }}</button><button :disabled="!ready" @click="recover">{{ text.return }}</button><NuxtLink :to="localPath('/arrival-lab')">{{ text.legacy }}</NuxtLink><label><input v-model="reduced" type="checkbox"> {{ text.motion }}</label></nav>
  <div v-if="failed" class="notice" role="alert">{{ text.failed }}</div><div v-else-if="!ready" class="notice" role="status">{{ text.loading }}</div>
  <section v-else class="onboarding" aria-live="polite"><template v-if="riding">{{ text.riding }} · {{ destination && islandById(destination).names[lang] }}</template><template v-else-if="near && !map && !overview"><button @click="board()">E · {{ text.ride }} {{ neighbor(routes.find(r=>r.id===near)!).names[lang] }}</button></template><template v-else><p v-if="visited.size===1">{{ text.intro }}</p><p>{{ text.station }}</p></template><p>{{ text.help }}</p><small>{{ visited.size }}/10 {{ text.visited }} · {{ text.interpretation }}</small></section>
  <div v-if="ready && !riding && !map && !overview" class="touch"><button v-for="[name,x,z] in [[text.left,-1,0],[text.forward,0,-1],[text.back,0,1],[text.right,1,0]] as const" :key="name" @pointerdown.prevent="($event.currentTarget as HTMLElement).setPointerCapture($event.pointerId);look?.analog(x,z)" @pointerup="look?.analog(0,0)" @pointercancel="look?.analog(0,0)" @lostpointercapture="look?.analog(0,0)">{{ name }}</button></div>
  <pre v-if="debug" class="debug">{{ debugState }}</pre>
  <section v-if="map" class="map-panel" role="dialog" aria-modal="true" :aria-label="text.map" @keydown.esc.stop="toggleMap" @keydown.tab="($event.target as HTMLElement).classList.contains('map-close') && $event.preventDefault()"><button class="map-close" @click="toggleMap">{{ text.close }}</button><svg viewBox="0 0 100 100" role="img" :aria-label="text.map"><line v-for="r in routes" :key="r.id" :x1="islandById(r.from).map[0]" :y1="islandById(r.from).map[1]" :x2="islandById(r.to).map[0]" :y2="islandById(r.to).map[1]"/><g v-for="i in islands" :key="i.id" :transform="`translate(${i.map[0]},${i.map[1]})`"><circle r="2.4" :class="{visited:visited.has(i.id),current:i.id===current}"/><text y="-4">{{ i.names[lang] }}</text><text y="6" lang="he" direction="rtl">{{ i.hebrew }}</text><text v-if="i.id==='tiferet'||i.id==='malkhut'" y="9.5" class="map-role">{{ i.id==='tiferet'?text.home:text.start }}</text></g><circle :cx="marker.x" :cy="marker.y" r="1" class="player"/></svg><p>{{ text.available }} · {{ currentIsland.names[lang] }}</p><p v-for="r in connections" :key="r.id">{{ neighbor(r).names[lang] }} · {{ neighbor(r).descriptions[lang] }}</p><small>{{ text.station }}</small></section>
 </main>
</template>
<style scoped>
.station-label{position:absolute;transform:translate(-50%,-100%);pointer-events:none;padding:.35rem .7rem;background:#142c40ed;border-bottom:2px solid #f9d595;color:#fff3d2;font-size:16px}.debug{position:absolute;right:1rem;top:13rem;pointer-events:none;background:#102235ee;padding:1rem;font:13px/1.4 monospace;white-space:pre-wrap}.tree-preview{position:fixed;inset:0;background:#263f54;color:#f4f2e9;font:16px/1.5 system-ui;overflow:hidden}.tree-preview :deep(canvas){display:block;width:100%;height:100%;touch-action:none}header{position:absolute;top:2rem;left:2rem;pointer-events:none;text-shadow:0 2px 14px #1a2a38}h1{font:400 clamp(1.5rem,3vw,2.6rem)/1.2 Georgia,serif;margin:.3rem 0}.eyebrow{font-size:.875rem;letter-spacing:.12em}header p{margin:.5rem 0}bdi{margin-left:.6rem}nav{position:absolute;right:1.5rem;top:1.5rem;display:flex;gap:.5rem;flex-wrap:wrap;max-width:430px;justify-content:flex-end}button,a{font:inherit;color:inherit;border:1px solid #c6d5d66b;border-radius:6px;background:#182e42e8;padding:.6rem .85rem;cursor:pointer;text-decoration:none}button:disabled{opacity:.5;cursor:default}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #ffe1a4;outline-offset:3px}label{background:#182e42e8;padding:.5rem;border-radius:6px}.onboarding{position:absolute;bottom:2rem;left:2rem;max-width:650px;background:#182e42df;padding:1rem 1.3rem;border-left:2px solid #e8d4a4;border-radius:4px}.onboarding p{margin:.25rem 0}small{font-size:.875rem;color:#d0dddf}.notice{position:absolute;inset:40% 15%;text-align:center;background:#182e42;padding:2rem}.touch{position:absolute;bottom:2rem;right:1.5rem;display:flex;gap:.3rem;touch-action:none}.map-panel{position:absolute;inset:1rem auto 1rem 50%;transform:translateX(-50%);width:min(94vw,650px);overflow:auto;box-sizing:border-box;padding:1rem 1.5rem;background:#12283bf5;border:1px solid #b7cbd480;border-radius:12px;box-shadow:0 20px 120px #0b192f99}.map-panel svg{display:block;width:100%;height:min(65vh,700px)}line{stroke:#9ab6c5;stroke-width:.35}circle{fill:#273d54;stroke:#d3d9d5;stroke-width:.4}circle.visited{fill:#789ca2}circle.current{stroke:#ffe0a0;stroke-width:.9}.player{fill:#fff3bb;stroke:#17334b;stroke-width:.3}text{fill:#f2ecdc;font:2.6px system-ui;text-anchor:middle}.map-role{font-size:2px;fill:#dfcb9c}.map-panel p{margin:.3rem 0}@media(max-width:850px){header{top:1rem;left:1rem;max-width:90%}header p{font-size:.875rem}nav{top:8.5rem;left:1rem;right:1rem;max-width:none;justify-content:flex-start;font-size:.875rem}.onboarding{bottom:5.5rem;left:1rem;right:1rem;padding:.7rem;font-size:.875rem}.touch{bottom:1rem;left:1rem;right:auto}.touch button{padding:.7rem}.eyebrow{letter-spacing:.03em}}
</style>
