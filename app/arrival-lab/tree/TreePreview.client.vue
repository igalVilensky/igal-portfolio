<script setup lang="ts">
import * as T from 'three';
import {createVisualFoundation} from './visual-foundation';
let visuals:ReturnType<typeof createVisualFoundation>|undefined;
import '../arrival.css';
import {Map as MapIcon,MousePointer2,Scan,Settings2,LogOut,Undo2,X,Mountain,Globe} from 'lucide-vue-next';
import TouchControls from '../TouchControls.vue';
import TreeMap from './TreeMap.vue';
import EntityConversation from '../EntityConversation.vue';
import {useWorldConversation,conversationCopy,type EntityId} from '../conversation';
import {navigationCopy} from '../navigation-copy';
import {createFamily} from '../family';
import {createInhabitantNavigation} from './inhabitant-navigation';
import {createMango} from './mango';
import {performFastTravel} from './fast-travel';
import {discoveryKey,readDiscovery,mergeDiscovery} from './discovery';

import {createJump} from '../jumping';
import {boardingState,acceptsWorldKey} from './boarding';
import {createLook} from '../camera';
import {createArrivalDiagnostics} from '../performance';
import {islandById,routes,onGround,destinationLabel,type IslandId,type Locale} from './topology';
import {createTreeWorld} from './world';
import {createFirmament} from './firmament';
import {createWorldPortal,worldPortalCopy} from '../world-portal';
import {createPassenger} from './passenger';
import {copy} from './copy';
import {createStudio,type Studio} from './creation-studio/studio.js';
import {createObjectPlacement} from './object-placement';
import {PhysicalObjectRegistry} from './physical-objects';
const physicalObjects=new PhysicalObjectRegistry();
import studioMarkup from './creation-studio/studio-ui.html?raw';
import './creation-studio/studio.css';
import {companionCopy} from './harmony/companion-copy';
import {activityCopy} from './harmony/activity-copy';
import {groups,presets,patterns,palettes,preset,createBasketballAim,type Preset} from './harmony/activities';
import {homeCopy,photoAssets,type PersonId} from './harmony/plan';
import {onBeforeRouteLeave} from 'vue-router';
import {duneCopy} from './harmony/terrarium-copy';
import {duneId,type DuneAction} from './harmony/terrarium';
const {locale,setLocale,t}=useI18n(),localPath=useLocalePath();
const lang=computed<Locale>(()=>locale.value==='de'?'de':locale.value==='ru'?'ru':'en'),text=computed(()=>copy[lang.value]);
const host=ref<HTMLDivElement>(),failed=ref(false),ready=ref(false),map=ref(false),overview=ref(false),reduced=ref(false),current=ref<IslandId>('malkhut'),visited=ref(new Set<IslandId>(['malkhut'])),near=ref(''),riding=ref(false),destination=ref<IslandId>(),marker=ref({x:50,y:92});
const studioUI=ref<HTMLDivElement>(),studioModal=ref(false);let studio:Studio|undefined,studioPointer=false;
const languageMenu=ref<HTMLDetailsElement>(),languageBusy=ref(false);
async function changeLanguage(language:Locale){if(languageBusy.value)return;languageBusy.value=true;try{await setLocale(language);}finally{languageBusy.value=false;if(languageMenu.value)languageMenu.value.open=false;resume();}}
const navCopy=computed(()=>navigationCopy[lang.value]);
const aim=new T.Raycaster(),aimPointer=new T.Vector2();let aimX=0,aimY=0,aimCentered=true;
function updateAim(x=aimX,y=aimY,center=aimCentered){aimX=x;aimY=y;aimCentered=center;if(!renderer||!camera)return;const rect=renderer.domElement.getBoundingClientRect();aimPointer.set(center?0:(x-rect.left)/rect.width*2-1,center?0:-(y-rect.top)/rect.height*2+1);camera.updateMatrixWorld();aim.setFromCamera(aimPointer,camera);}
const settings=ref(false),touchMode=ref(false),pointerLocked=ref(false),mouseUnavailable=ref(false);
let family:ReturnType<typeof createFamily>|undefined,mango:ReturnType<typeof createMango>|undefined;
const encounter=useWorldConversation();
const encounterText=computed(()=>conversationCopy[lang.value]);
const activePerson=ref<EntityId|null>(null),npcTarget=ref<{id:EntityId;name:string}>();
function releasePointer(){look?.stop();if(document.pointerLockElement===renderer?.domElement)document.exitPointerLock();}
function resume(){updateAim(0,0,true);look?.setEnabled(!map.value&&!settings.value&&!overview.value&&!riding.value&&!inspection.value&&!activePerson.value&&!studioModal.value);look?.stop();renderer?.domElement.focus({preventScroll:true});}
function toggleSettings(){if(!ready.value||riding.value)return;if(map.value)map.value=false;settings.value=!settings.value;if(settings.value){look?.setEnabled(false);releasePointer();nextTick(()=>host.value?.querySelector<HTMLButtonElement>('#arrival-controls button')?.focus());}else resume();}
async function toggleCamera(){if(pointerLocked.value)look?.unlock();else{mouseUnavailable.value=!(await look?.lock());}}
function persistDiscovery(id:IslandId){visited.value=mergeDiscovery(visited.value,[id]);try{visited.value=mergeDiscovery(visited.value,readDiscovery(localStorage.getItem(discoveryKey)));localStorage.setItem(discoveryKey,JSON.stringify([...visited.value]));}catch{}}
function travelTo(id:IslandId){if(!world||!camera||guardDune())return false;return performFastTravel(id,visited.value,{
 ready:ready.value,busy:riding.value||passenger.active,camera,canWalk:p=>world!.canWalk(p),
 begin(){studio?.close();releasePointer();look?.setEnabled(false);map.value=false;settings.value=false;overview.value=false;inspection.value=undefined;encounter.close();activePerson.value=null;family?.converse(null);},
 reset(){jump.reset();},setCurrent(id){current.value=id;},
 activate(id){world!.update(elapsed,id,camera.position,undefined,undefined,reduced.value);family?.update(elapsed*1000,0,reduced.value,camera.position,id==='tiferet');mango?.update(0,reduced.value,camera.position,[],id==='tiferet');},sync:syncLook,resume,
 });}

function openEncounter(id:EntityId){activePerson.value=id;family?.converse(id);encounter.open(id);look?.setEnabled(false);releasePointer();}
function closeEncounter(){encounter.close();activePerson.value=null;family?.converse(null);if(ready.value)resume();}
const homeText=computed(()=>homeCopy[lang.value]);
const homeNear=ref(false),homeTarget=ref<{id:string;title:string;body:string;person?:PersonId;status?:string}>(),inspection=ref<typeof homeTarget.value>();
const activity=ref<ReturnType<ReturnType<typeof import('./harmony/activities').createActivities>['update']>>();
const lightState=ref<ReturnType<typeof import('./harmony/activities').lighting>>();
const companionText=computed(()=>companionCopy[lang.value]);
const mangoTarget=ref(false);
const activityText=computed(()=>activityCopy[lang.value]);
function saveLights(){const a=world?.home?.activities;if(a&&lightState.value){Object.assign(a.state,lightState.value);a.save();}}
function lightPanelToggle(event:Event){const open=(event.currentTarget as HTMLDetailsElement).open;if(open){look?.setEnabled(false);releasePointer();}else resume();}
function toggleMoon(){const a=world?.home?.activities;if(a&&lightState.value){a.toggleMobile();lightState.value.mobilePaused=a.state.mobilePaused;}}
function setLights(p:Preset){if(lightState.value){preset(lightState.value,p);saveLights();}}
const duneText=computed(()=>duneCopy[lang.value]);
const duneActions=ref<DuneAction[]>([]),duneMenu=ref(false),duneHeld=ref(false),duneNotice=ref(false);
let duneNoticeTimer:ReturnType<typeof setTimeout>|undefined;
function guardDune(){
 if(!world?.home?.dune.held)return false;
 duneNotice.value=true;clearTimeout(duneNoticeTimer);
 duneNoticeTimer=setTimeout(()=>{duneNotice.value=false;},2700);
 return true;
}
onBeforeRouteLeave(to=>/\/arrival-lab\/tree-preview\/?$/.test(to.path)||!guardDune());
function handsOccupied(){
 return !!((physicalObjects.held&&physicalObjects.held!==duneId)||studio?.held||world?.home?.activities.held||world?.home?.domestic.carried);
}
function refreshDune(enabled:boolean){
 const dune=world?.home?.dune;
 duneHeld.value=!!dune?.held;
 const actions=enabled?dune?.actions(camera,handsOccupied())??[]:[];
 if(actions.join()!==duneActions.value.join())duneActions.value=actions;
 if(!actions.length)duneMenu.value=false;
}
function toggleDune(){
 if(duneActions.value.length){duneMenu.value=!duneMenu.value;if(duneMenu.value)releasePointer();}
 else guardDune();
}
function useDune(action:DuneAction){
 if(current.value!=='tiferet'||!world?.home?.dune.interact(action,camera,handsOccupied()))return;
 if(action==='pickup'||action==='return'){duneMenu.value=false;duneNotice.value=false;resume();}
 refreshDune(true);
}
const carryProbe=new T.Vector3();
const basketballEngaged=ref(false),basketballAim=ref(false),aimFallback=ref(false);let basketballSession:ReturnType<typeof createBasketballAim>|undefined;
function endBasketballAim(reset=true){basketballSession?.exit(reset);if(reset)basketballEngaged.value=false;}
function resetBall(){endBasketballAim();basketballEngaged.value=true;renderer?.domElement.focus({preventScroll:true});}
function basketballMode(round:boolean){endBasketballAim(false);basketballEngaged.value=true;if(round)world?.home?.activities.startRound();else world?.home?.activities.free();renderer?.domElement.focus({preventScroll:true});}
function pickupBall(){if(studio?.held||world?.home?.dune.held)return;void basketballSession?.enter();}
function throwBall(){const home=world?.home,a=home?.activities;if(!home||!a?.charging)return;const d=camera.getWorldDirection(new T.Vector3());home.root.updateMatrixWorld();d.transformDirection(home.root.matrixWorld.clone().invert());a.release(d);endBasketballAim(false);}
function inspect(){if(world?.home?.activities.held)return true;if(activity.value?.near&&!activity.value.done){pickupBall();return true;}if(!homeTarget.value)return false;if(world?.home?.activate(homeTarget.value.id,camera))return true;if(homeTarget.value.id==='play-blocks')return true;inspection.value={...homeTarget.value};look?.setEnabled(false);if(document.pointerLockElement)document.exitPointerLock?.();nextTick(()=>host.value?.querySelector<HTMLButtonElement>('.home-close')?.focus());return true;}
function closeInspection(){inspection.value=undefined;resume();}
function interact(x=0,y=0,center=true){if(portalNear.value&&!map.value&&!settings.value&&!overview.value&&!inspection.value&&!activePerson.value&&!studioModal.value){void enterLegacy();return;}if(studioModal.value||map.value||settings.value||overview.value||riding.value||inspection.value||activePerson.value)return;// A valid station owns E before carried-object placement.
 if(world?.home?.dune.held){toggleDune();return;}
 if(!world?.home?.activities.held&&ready.value&&eligibility().accepted){board();return;}if(!world?.home?.activities.held&&studio?.act())return;if(world?.home?.activities.held)return;if(duneActions.value.length){toggleDune();return;}updateAim(x,y,center);refreshTargets();if(!ready.value||map.value||settings.value||overview.value||riding.value||inspection.value||activePerson.value)return;if(activity.value?.near&&!activity.value.done){pickupBall();return;}if(activity.value?.directorNear){const panel=host.value?.querySelector<HTMLDetailsElement>('.light-console');if(panel){panel.open=true;panel.querySelector('summary')?.focus();}return;}if(eligibility().accepted)board();else if(mangoTarget.value)mango?.pet();else if(npcTarget.value)openEncounter(npcTarget.value.id);else inspect();}
function homeRecovery(){if(!world?.home||riding.value||current.value!=='tiferet'||guardDune())return;if(overview.value)toggleOverview();if(map.value)toggleMap();closeInspection();camera.position.copy(world.home.entrance());camera.lookAt(world.home.root.localToWorld(new T.Vector3(0,1.9,0)));jump.reset();syncLook();}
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
function board(){if(!ready.value||studioModal.value||guardDune())return;const state=eligibility();if(!state.accepted||!state.nearest)return;if(passenger.start(state.nearest.route,current.value,camera)){jump.reset();look?.setEnabled(false);riding.value=true;destination.value=passenger.destination;near.value='';renderer?.domElement.focus({preventScroll:true});}}
function requestJump(){if(world?.home?.activities.held||world?.home?.dune.held)return;if(ready.value&&!passenger.active&&!map.value&&!settings.value&&!overview.value&&!inspection.value&&!activePerson.value)jump.request();}
function recover(){if(riding.value)return;travelTo('malkhut');}
function toggleMap(){if(guardDune())return;studio?.close();if(!ready.value||riding.value||passenger.active)return;if(inspection.value)closeInspection();if(activePerson.value)closeEncounter();settings.value=false;map.value=!map.value;if(map.value){look?.setEnabled(false);releasePointer();}else resume();}
function toggleOverview(){if(guardDune())return;studio?.close();if(!ready.value||riding.value)return;settings.value=false;map.value=false;if(inspection.value)closeInspection();overview.value=!overview.value;if(overview.value){saved.copy(camera.position);savedRotation.copy(camera.quaternion);camera.position.set(0,1450,650);camera.lookAt(0,0,-340);look?.setEnabled(false);}else{camera.position.copy(saved);camera.quaternion.copy(savedRotation);syncLook();look?.setEnabled(!map.value);renderer?.domElement.focus({preventScroll:true});}}
const flightText=computed(()=>({en:{title:'Flight movement',keys:'Optional: WASD move · Shift boost · R upright · drag to look',touch:'Optional movement · drag to look',upright:'Upright'},de:{title:'Flugbewegung',keys:'Optional: WASD bewegen · Umschalt schneller · R aufrichten · Ziehen zum Umsehen',touch:'Optionale Bewegung · Ziehen zum Umsehen',upright:'Aufrichten'},ru:{title:'Управление полётом',keys:'По желанию: WASD движение · Shift ускорение · R выровнять · обзор перетаскиванием',touch:'Движение по желанию · обзор перетаскиванием',upright:'Выровнять'}}[lang.value]));
const localePath=useLocalePath(),portalNear=ref(false),portalNotice=ref(''),worldTransition=ref(false);
const portalText=computed(()=>worldPortalCopy[lang.value]);let worldPortal:ReturnType<typeof createWorldPortal>|undefined;
const router = useRouter();
let portalTimer: ReturnType<typeof setTimeout> | undefined;
let disposed = false;
let runFrame: FrameRequestCallback | undefined;
function stopLoop() {
 cancelAnimationFrame(raf);
 raf = 0;
}
function startLoop() {
 if (raf || !runFrame || disposed || worldTransition.value || document.hidden) return;
 previous = 0;
 diagnostics?.reset();
 raf = requestAnimationFrame(runFrame);
}
async function enterLegacy() {
 if (worldTransition.value || !portalNear.value || !ready.value || riding.value || guardDune()) return;
 if (physicalObjects.held || studio?.held || world?.home?.domestic.carried || world?.home?.activities.held) {
  portalNotice.value = portalText.value.held;
  return;
 }
 worldTransition.value = true;
 look?.setEnabled(false);
 releasePointer();
 stopLoop();
 portalTimer = setTimeout(async () => {
  try {
   if (!await router.push({ path: localePath('/arrival-lab'), query: { worldPortal: 'keter' } })) return;
  } catch (error) {
   console.error('Inner World portal navigation:', error);
  }
  if (disposed) return;
  worldTransition.value = false;
  resume();
  startLoop();
 }, reduced.value ? 0 : 450);
}
const flightKeys=new Set<string>();
function steerFlight(){passenger.steer(Number(flightKeys.has('KeyD'))-Number(flightKeys.has('KeyA')),Number(flightKeys.has('KeyW'))-Number(flightKeys.has('KeyS')),flightKeys.has('ShiftLeft')||flightKeys.has('ShiftRight'));}
function key(e:KeyboardEvent){
 if(e.code==='Escape'&&duneMenu.value){e.preventDefault();e.stopImmediatePropagation();duneMenu.value=false;resume();return;}
 if(e.code==='Escape'&&world?.home?.dune.held&&!settings.value){e.preventDefault();e.stopImmediatePropagation();guardDune();return;}

 if(passenger.active&&acceptsWorldKey(e.target)&&['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyR'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(e.code==='KeyR')passenger.upright();else{flightKeys.add(e.code);steerFlight();}return;}

 if(studio?.key(e)){e.preventDefault();e.stopImmediatePropagation();return;}if(studioModal.value)return;
 const a=world?.home?.activities;
 if(activity.value?.inPlay&&acceptsWorldKey(e.target)&&e.code==='KeyR'){e.preventDefault();e.stopImmediatePropagation();endBasketballAim();return;}
 if(a?.held&&acceptsWorldKey(e.target)&&['Space','Escape','KeyE'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape')endBasketballAim();else if(e.code==='Space'&&!e.repeat)a.startCharge();return;}

 if(e.code==='Escape'&&activePerson.value){e.preventDefault();e.stopImmediatePropagation();closeEncounter();return;}
 if(e.code==='Escape'&&settings.value){e.preventDefault();e.stopImmediatePropagation();toggleSettings();return;}
 if(e.code==='Escape'&&inspection.value){e.preventDefault();e.stopImmediatePropagation();closeInspection();return;}
 if(e.code==='Escape'&&map.value){e.preventDefault();e.stopImmediatePropagation();toggleMap();return;}
 if(e.code==='Escape'&&overview.value){e.preventDefault();e.stopImmediatePropagation();toggleOverview();return;}
 if(e.code==='KeyE'&&acceptsWorldKey(e.target)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)interact();return;}
 if(e.code==='Space'&&acceptsWorldKey(e.target)&&!(e.target as HTMLElement)?.closest('button,a')){e.preventDefault();if(!e.repeat)requestJump();return;}
 if(e.defaultPrevented||inspection.value||settings.value||activePerson.value)return;if((e.target as HTMLElement)?.closest('input,select,button,a,textarea,[contenteditable=true],[role=dialog]'))return;if(e.code==='KeyM'){e.preventDefault();toggleMap();}}
function refreshTargets(){
 npcTarget.value=undefined;mangoTarget.value=false;
 const free=current.value==='tiferet'&&!riding.value&&!map.value&&!settings.value&&!overview.value&&!inspection.value&&!activePerson.value;
 homeTarget.value=free?world?.home?.nearest(camera.position,lang.value,aim):undefined;
 if(free&&mango&&mango.root.position.distanceTo(camera.position)<2.5&&aim.intersectObject(mango.root,true).length){const hit=aim.intersectObject(mango.root,true)[0]!;mangoTarget.value=!world?.home?.obstacles.some(o=>{const h=aim.intersectObject(o.mesh,false)[0];return h&&h.distance<hit.distance-.05;});}
 if(!free||world?.home?.activities.held){homeTarget.value=undefined;return;}let distance=3.5;
 for(const p of family?.people||[]){const hit=aim.intersectObject(p.target,false)[0];if(!hit||hit.distance>=distance)continue;const block=world?.home?.obstacles.some(o=>{const h=aim.intersectObject(o.mesh,false)[0];return h&&h.distance<hit.distance;});if(!block){npcTarget.value={id:p.spec.id as EntityId,name:p.spec.name};distance=hit.distance;}}
}
function trapSettings(e:KeyboardEvent){if(e.code==='Escape'){e.preventDefault();toggleSettings();return;}if(e.key!=='Tab')return;const nodes=host.value?.querySelectorAll<HTMLElement>('#arrival-controls button,#arrival-controls input');if(!nodes?.length)return;const first=nodes[0]!,last=nodes[nodes.length-1]!;if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
function motionChange(){reduced.value=!!media?.matches;}
onMounted(()=>{
 try{
 try{visited.value=mergeDiscovery(visited.value,readDiscovery(localStorage.getItem(discoveryKey)));}catch{}
 touchMode.value=matchMedia('(pointer: coarse)').matches;
 const detect=(e:PointerEvent)=>{if(e.pointerType==='touch')touchMode.value=true;else if(e.pointerType==='mouse')touchMode.value=false;};window.addEventListener('pointerdown',detect);removers.push(()=>window.removeEventListener('pointerdown',detect));
 const storage=(e:StorageEvent)=>{if(e.key===discoveryKey)visited.value=mergeDiscovery(visited.value,readDiscovery(e.newValue));};window.addEventListener('storage',storage);removers.push(()=>window.removeEventListener('storage',storage));
 const scene=new T.Scene();camera=new T.PerspectiveCamera(62,1,.2,8000);camera.position.set(...currentIsland.value.spawn);camera.lookAt(0,3.4,299.4);
 renderer=new T.WebGLRenderer({antialias:!touchMode.value,alpha:false});visuals=createVisualFoundation(renderer,scene,touchMode.value);
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label',text.value.help);host.value!.prepend(canvas);
 let flightPointer:number|undefined,lastX=0,lastY=0;
 const down=(e:PointerEvent)=>{if(!passenger.active||map.value||flightPointer!==undefined||(e.pointerType!=='touch'&&e.button!==0))return;flightPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);};
 const move=(e:PointerEvent)=>{if(!passenger.active||map.value)return;if(document.pointerLockElement===canvas){passenger.look(e.movementX,e.movementY);return;}if(e.pointerId!==flightPointer)return;passenger.look(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY;};
 const up=(e:PointerEvent)=>{if(e.pointerId===flightPointer)flightPointer=undefined;};
 for(const [name,handler] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up]] as const){canvas.addEventListener(name,handler as EventListener);removers.push(()=>canvas.removeEventListener(name,handler as EventListener));}

 world=createTreeWorld(scene);world.home?.dune.bind(physicalObjects,scene);const saveDune=()=>world?.home?.dune.save();window.addEventListener('pagehide',saveDune);removers.push(()=>window.removeEventListener('pagehide',saveDune));let crown:T.Object3D|undefined;world.root.traverse(o=>{if(o.userData.worldPortal)crown=o;});if(crown){worldPortal=createWorldPortal(crown,11.85,new T.Vector3(0,-10.35,3));if(new URLSearchParams(location.search).get('worldPortal')==='arrival'){current.value='keter';camera.position.copy(worldPortal.threshold);camera.lookAt(new T.Vector3(...islandById('keter').position).setY(camera.position.y));persistDiscovery('keter');}}
 studio=createStudio(scene,camera,renderer,studioUI.value!,{registry:physicalObjects,placement:createObjectPlacement([...world.jumpSolids,...(world.home?.supportMeshes||[]),...(world.home?.furniture||[])],world.home,()=>studio?.root),locale:()=>lang.value,modal(open){studioModal.value=open;if(open){studioPointer=pointerLocked.value;look?.setEnabled(false);releasePointer();nextTick(()=>studioUI.value?.querySelector<HTMLElement>('#ed:not([hidden]) input,#col:not([hidden]) input,#col:not([hidden]) button')?.focus());}else if(ready.value){resume();if(studioPointer&&navigator.userActivation?.isActive)void look?.lock();studioPointer=false;}}});if(world.home){const navigation=createInhabitantNavigation(world.home);family=createFamily(scene,[],{},navigation);mango=createMango(scene,navigation,{domestic:world.home.domestic,allowed:p=>{const q=world!.home!.root.worldToLocal(p.clone());return Math.abs(q.x)<17.6&&Math.abs(q.z)<13.6&&!(q.y<1&&q.x< -4&&q.z>3);}});}jump=createJump(world.jumpSolids);firmament=createFirmament(scene);visuals.register(scene);
 if(new URLSearchParams(location.search).has('visuals')){const api={get config(){return visuals?.config;},apply:(value:unknown)=>visuals?.apply(value),exportJSON:()=>visuals?.exportJSON(),inspect:()=>({renderer,scene,camera,world,studio,physicalObjects}),flight:{get config(){return passenger.config;},apply:(value:Parameters<typeof passenger.configure>[0])=>passenger.configure(value),inspect:()=>world?.lightstream.networks.map(n=>({id:n.route.id,length:n.route.length,...n.route.flight})),exportJSON:()=>JSON.stringify(passenger.config,null,2)},streams:{inspect:()=>world?.lightstream.networks.map(n=>({id:n.route.id,config:n.config})),apply:(id:string,value:Parameters<NonNullable<typeof world>["lightstream"]["networks"][number]["apply"]>[0])=>world?.lightstream.networks.find(n=>n.route.id===id)?.apply(value),exportJSON:()=>JSON.stringify(world?.lightstream.networks.map(n=>({id:n.route.id,...n.config})),null,2)},navigation:()=>({current:current.value,visited:[...visited.value],riding:riding.value,locale:lang.value,boarding:eligibility(),owner:passenger.owner}),view:(id:IslandId,position:[number,number,number],target:[number,number,number])=>{if(!islandById(id)||![...position,...target].every(Number.isFinite))return;if(world?.home?.dune.held)world.home.dune.recover();current.value=id;camera.position.set(...position);camera.lookAt(...target);jump.reset();syncLook();}};Object.assign(window,{innerWorldVisuals:api});removers.push(()=>{delete (window as any).innerWorldVisuals;});}
 debug.value=new URLSearchParams(location.search).has('diagnostics');
 if(debug.value){diagnostics=createArrivalDiagnostics(renderer);diagnostics.observeZones(()=>({world:'tree-preview',current:current.value,owner:passenger.owner,activity:world?.activity()}));}
 look=createLook(camera,canvas,{activate:(x,y,center)=>interact(x,y,center),target:(x,y,center)=>updateAim(x,y,center),hover:(x,y,center)=>{updateAim(x,y,center);canvas.style.cursor=npcTarget.value||homeTarget.value||near.value?'pointer':'grab';},escape:()=>look?.stop(),manual:()=>{},jump:requestJump,lockChanged:locked=>{pointerLocked.value=locked;if(locked)mouseUnavailable.value=false;basketballSession?.lockChanged(locked);}});syncLook();
 basketballSession=createBasketballAim({pickup:()=>{const success=!!world?.home?.activities.pickup();if(success){jump.reset();basketballEngaged.value=true;}return success;},reset:()=>world?.home?.activities.reset(),focus:()=>canvas.focus({preventScroll:true}),stop:()=>look?.stop(),isLocked:()=>document.pointerLockElement===canvas,lock:()=>look!.lock(),touch:()=>touchMode.value,unlock:()=>look?.unlock(),changed:(active,fallback)=>{basketballAim.value=active;aimFallback.value=fallback;}});
 media=matchMedia('(prefers-reduced-motion: reduce)');motionChange();media.addEventListener('change',motionChange);
 resize=new ResizeObserver(()=>{if(!host.value||!renderer)return;const w=host.value.clientWidth,h=host.value.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();});resize.observe(host.value!);
 window.addEventListener('keydown',key,true);
 const flightUp=(e:KeyboardEvent)=>{flightKeys.delete(e.code);if(passenger.active)steerFlight();};
 const flightBlur=()=>{flightKeys.clear();passenger.steer(0,0);};
 window.addEventListener('keyup',flightUp,true);window.addEventListener('blur',flightBlur);
 removers.push(()=>{window.removeEventListener('keyup',flightUp,true);window.removeEventListener('blur',flightBlur);});
 const upBall=(e:KeyboardEvent)=>{if(e.code==='Space'&&world?.home?.activities.held){e.preventDefault();e.stopImmediatePropagation();throwBall();}};
 const downBall=(e:PointerEvent)=>{if(e.pointerType!=='touch'&&e.button===0&&world?.home?.activities.held){e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});world.home.activities.startCharge();}};
 const aimBall=(e:PointerEvent)=>{if(!basketballAim.value||!world?.home?.activities.held||document.pointerLockElement===canvas)return;if(e.pointerType==='touch')return;e.stopImmediatePropagation();look?.restore(look.yaw-e.movementX*.0022,T.MathUtils.clamp(look.pitch-e.movementY*.0022,-1.3,1.3));};
 const releaseBall=(e:PointerEvent)=>{if(e.pointerType==='touch'||e.button!==0||!world?.home?.activities.charging)return;e.preventDefault();e.stopImmediatePropagation();throwBall();};
 const pointerCancelBall=(e:PointerEvent)=>{if(e.pointerType==='touch')world?.home?.activities.cancelCharge();else endBasketballAim();};
 const cancelBall=()=>{if(basketballAim.value)endBasketballAim();};
 const hiddenBall=()=>{if(document.hidden)cancelBall();};
 window.addEventListener('keyup',upBall,true);canvas.addEventListener('pointerdown',downBall,true);canvas.addEventListener('pointermove',aimBall,true);window.addEventListener('pointerup',releaseBall,true);window.addEventListener('pointercancel',pointerCancelBall,true);window.addEventListener('blur',cancelBall);document.addEventListener('visibilitychange',hiddenBall);
 removers.push(()=>{endBasketballAim();window.removeEventListener('keyup',upBall,true);canvas.removeEventListener('pointerdown',downBall,true);canvas.removeEventListener('pointermove',aimBall,true);window.removeEventListener('pointerup',releaseBall,true);window.removeEventListener('pointercancel',pointerCancelBall,true);window.removeEventListener('blur',cancelBall);document.removeEventListener('visibilitychange',hiddenBall);});
 if(world.home)lightState.value={...world.home.activities.state};ready.value=true;
 const visibility = () => { if (document.hidden) stopLoop(); else startLoop(); };
 document.addEventListener('visibilitychange', visibility);
 removers.push(() => document.removeEventListener('visibilitychange', visibility));
 runFrame = function frame(now: number) {
 raf = 0;
 if (disposed || worldTransition.value || document.hidden) return;
 raf=requestAnimationFrame(frame);const dt=Math.min(.05,previous?(now-previous)/1000:0);previous=now;elapsed+=dt;diagnostics?.beginFrame(now);diagnostics?.phase('movement');
 if(passenger.active){const arrived=passenger.update(dt,camera,reduced.value);if(arrived){jump.reset();current.value=arrived;persistDiscovery(arrived);riding.value=false;destination.value=undefined;syncLook();look?.setEnabled(!map.value);if(!map.value)renderer?.domElement.focus({preventScroll:true});}}
 else if(!worldTransition.value&&!map.value&&!settings.value&&!overview.value&&!inspection.value&&!activePerson.value&&!studioModal.value){look!.update(dt,reduced.value);const delta=look!.movement(dt,jump.airborne).delta;if(current.value==='chokhmah'&&Math.abs(camera.position.x-studio!.root.position.x)<5&&Math.abs(camera.position.z-studio!.root.position.z)<4.2)delta.multiplyScalar(.46).clampLength(0,3.4*dt);const next=camera.position.clone().add(delta);let floorEye=world!.home?.nearby(camera.position)&&current.value==='tiferet'?world!.home.floorEye(camera.position,jump.offset):1.65;
 const dune=world!.home?.dune;
 const carryAllowed=!dune?.held||world!.home!.canCarryDune(next,carryProbe);
 if(!carryAllowed&&delta.lengthSq()>0&&!duneNotice.value)guardDune();
 if(carryAllowed&&onGround(currentIsland.value,next,2)&&studio!.canWalk(next)){floorEye=world!.move(camera.position,delta,current.value,jump.offset);}
 if(current.value==='chokhmah'&&Math.abs(camera.position.x-studio!.root.position.x)<4&&Math.abs(camera.position.z-studio!.root.position.z)<3)floorEye=1.65+studio!.root.position.y;
 jump.update(dt,camera.position,floorEye,true);
 }
 const a=world?.home?.activities;if(a){activity.value=a.update(dt,camera,reduced.value,current.value==='tiferet'&&!map.value&&!settings.value&&!overview.value&&!riding.value&&!inspection.value&&!activePerson.value);if(basketballAim.value&&!activity.value?.held)endBasketballAim(false);if(!activity.value?.inPlay)basketballEngaged.value=false;}
 worldPortal?.update(dt,camera.position,reduced.value);portalNear.value=current.value==='keter'&&!!worldPortal?.near(camera.position);if(!portalNear.value)portalNotice.value='';
 world?.home?.domestic.update(dt,camera,reduced.value);world?.home?.dune.update(dt,camera,reduced.value,current.value==='tiferet'&&!riding.value);
 refreshDune(current.value==='tiferet'&&!riding.value&&!map.value&&!overview.value&&!settings.value&&!inspection.value&&!activePerson.value&&!studioModal.value);
 homeNear.value=current.value==='tiferet'&&!!world?.home?.active;
 if(!overview.value)marker.value={x:50+camera.position.x/8,y:8+(camera.position.z+1000)/16};const state=eligibility();near.value=state.accepted?state.nearest!.route.id:'';
 if(debug.value)debugState.value={island:current.value,station:state.nearest?.route.id||'',destination:state.destination||'',distance:state.nearest?.distance||0,accepted:state.accepted,reason:state.reason,owner:passenger.owner,route:passenger.route?.id||'',progress:passenger.progress};
 if(!map.value&&!settings.value&&!activePerson.value&&!overview.value&&!riding.value&&!homeNear.value&&!inspection.value){camera.updateMatrixWorld();stationLabels.value=connections.value.flatMap(r=>{const point=new T.Vector3(...currentIsland.value.stations[r.id]!).add(new T.Vector3(0,7,0));if(point.distanceTo(camera.position)>110)return [];point.project(camera);return point.z<1&&point.z>-1&&Math.abs(point.x)<.95&&Math.abs(point.y)<.9?[{id:r.id,name:destinationLabel(r,current.value,lang.value)!,x:(point.x+1)*50,y:(1-point.y)*50}]:[];});}else stationLabels.value=[];
 updateAim();refreshTargets();
 family?.converse(activePerson.value,encounter.phase.value);
 family?.update(elapsed*1000,dt,reduced.value,camera.position,current.value==='tiferet'&&!riding.value);
 mango?.update(dt,reduced.value,camera.position,family?.people.map(p=>p.person.position)||[],current.value==='tiferet'&&!riding.value);
 diagnostics?.phase('transport');world!.lightstream.setTravelSpeed(passenger.active?passenger.speed:1);world!.lightstream.setPointScale(renderer!.domElement.height/(2*Math.tan(camera.fov*Math.PI/360)));world!.update(elapsed,current.value,camera.position,passenger.route?.id,passenger.destination,reduced.value,passenger.progress,visuals?.config.quality);diagnostics?.phase('atmosphere');firmament!.update(elapsed,reduced.value,camera.position);studio!.update(dt,elapsed,current.value,reduced.value,!world!.home?.dune.held&&!map.value&&!settings.value&&!overview.value&&!riding.value&&!inspection.value&&!activePerson.value);visuals?.update(camera.position);if(!studio!.renderEditor())renderer!.render(scene,camera);diagnostics?.endFrame(now,'tree-preview');
 };startLoop();
 }catch(error){failed.value=true;console.error('Tree preview initialization failed',error);cleanup();}
});
function cleanup(){if(disposed)return;disposed=true;stopLoop();runFrame=undefined;clearTimeout(portalTimer);clearTimeout(duneNoticeTimer);worldPortal?.dispose();visuals?.dispose();removers.splice(0).forEach(remove=>remove());resize?.disconnect();window.removeEventListener('keydown',key,true);media?.removeEventListener('change',motionChange);look?.dispose();passenger.cancel();diagnostics?.dispose();encounter.close();family?.dispose();mango?.dispose();studio?.dispose();world?.dispose();physicalObjects.clear();firmament?.dispose();renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove();}
onBeforeUnmount(cleanup);
</script>
<template>
 <main ref="host" class="tree-preview">
  <div ref="studioUI" class="creation-studio-ui" hidden v-html="studioMarkup"/>
  <div v-for="label in stationLabels" :key="label.id" class="station-label" :style="{left:label.x+'%',top:label.y+'%'}">{{ label.name }}</div>
  <div class="world-dock">
   <section v-if="riding" class="flight-controls" :aria-label="flightText.title">
    <span>{{touchMode?flightText.touch:flightText.keys}}</span>
    <div class="flight-actions">
     <template v-if="touchMode">
      <button v-for="control in [{label:'←',x:-1,y:0},{label:'→',x:1,y:0},{label:'↑',x:0,y:1},{label:'↓',x:0,y:-1}]"
       :key="control.label" :aria-label="flightText.title+' '+control.label"
       @pointerdown.stop.prevent="(e)=>{(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);passenger.steer(control.x,control.y)}"
       @pointerup="passenger.steer(0,0)" @pointercancel="passenger.steer(0,0)" @lostpointercapture="passenger.steer(0,0)"
       @keydown.space.enter.prevent="passenger.steer(control.x,control.y)" @keyup.space.enter.prevent="passenger.steer(0,0)"
       @blur="passenger.steer(0,0)">{{control.label}}</button>
     </template>
     <button @click="passenger.upright()">{{flightText.upright}}</button>
    </div>
   </section>
   <nav class="arrival-tools" :inert="map||settings||!!inspection||!!activePerson||studioModal" @focusin="releasePointer" @pointerdown="releasePointer" @keydown.stop :aria-label="navCopy.settings">
    <button data-action="map" :disabled="!ready||riding" :aria-expanded="map" :aria-label="text.map" :title="text.map" @click="toggleMap"><MapIcon/></button>
    <button v-if="!touchMode" :disabled="!ready||riding||overview" :aria-pressed="pointerLocked" :aria-label="pointerLocked?navCopy.cameraLock:navCopy.cameraDrag" :title="pointerLocked?navCopy.cameraLock:navCopy.cameraDrag" @click="toggleCamera"><Scan v-if="pointerLocked"/><MousePointer2 v-else/></button>
    <button :disabled="!ready||riding" :aria-label="navCopy.settings" :title="navCopy.settings" @click="toggleSettings"><Settings2/></button>
    <button :disabled="!ready||riding" :aria-label="overview?text.resume:text.overview" :title="overview?text.resume:text.overview" @click="toggleOverview"><Mountain/></button>
    <button v-if="current!=='malkhut'" :disabled="riding" :aria-label="text.return" :title="text.return" @click="recover"><Undo2/></button>
    <details ref="languageMenu" class="world-language" @keydown.esc.prevent.stop="languageMenu!.open=false" @toggle="(event)=>{if((event.target as HTMLDetailsElement).open){look?.setEnabled(false);releasePointer();}else resume();}">
     <summary :aria-label="t('language.label')" :title="t('language.label')"><Globe aria-hidden="true"/><span>{{lang.toUpperCase()}}</span></summary>
     <div role="group" :aria-label="t('language.label')"><button v-for="language in (['en','de','ru'] as const)" :key="language" :lang="language" :disabled="languageBusy" :aria-pressed="lang===language" @click="changeLanguage(language)">{{language.toUpperCase()}}</button></div>
    </details>
    <NuxtLink :to="localPath('/arrival-lab')" @click="guardDune()&&$event.preventDefault()" :aria-label="text.legacy" :title="text.legacy"><LogOut/></NuxtLink>
   </nav>
  </div>
  <section v-if="settings" id="arrival-controls" class="arrival-controls" role="dialog" aria-modal="true" :aria-label="navCopy.settings" @keydown="trapSettings">
   <header><strong>{{navCopy.settings}}</strong><button :aria-label="text.close" @click="toggleSettings"><X/></button></header><p>{{text.help}}</p>
   <label><input v-model="reduced" type="checkbox">{{text.motion}}</label><button v-if="current==='tiferet'" @click="toggleSettings();homeRecovery()">{{homeText.return}}</button>
  </section>
  <div v-if="failed" class="notice" role="alert">{{ text.failed }}</div><div v-else-if="!ready" class="notice" role="status">{{ text.loading }}</div>
  <div v-if="duneActions.length" class="dune-context" :class="{'dune-touch':touchMode}">
   <div v-if="duneMenu" id="dune-actions" class="dune-actions" role="group" :aria-label="duneText.context">
    <button v-for="action in duneActions" :key="action" @click="useDune(action)">{{duneText[action]}}</button>
   </div>
   <button class="arrival-context" aria-controls="dune-actions" :aria-expanded="duneMenu" @click="toggleDune">
    {{duneHeld?duneText.held:duneText.context}} <kbd v-if="!touchMode">E</kbd>
   </button>
  </div>
  <p v-if="duneNotice" class="dune-notice" role="status">{{duneText.returnFirst}}</p>
  <button v-if="!duneActions.length&&ready&&!map&&!settings&&!overview&&!riding&&!inspection&&!activePerson&&(near||mangoTarget||npcTarget||homeTarget||activity?.directorNear)" class="arrival-context" :class="{'arrival-context-touch':touchMode}" @click="interact()">{{activity?.directorNear?activityText.lights:near?destinationLabel(routes.find(r=>r.id===near)!,current,lang):mangoTarget?companionText.pet:npcTarget?npcTarget.name+' · '+encounterText.talk:homeTarget?.title}} <kbd>E</kbd></button>
  <div v-if="worldTransition" class="world-transition" aria-live="polite">{{portalText.enter}}</div>
  <button v-if="portalNear&&!map&&!settings&&!overview&&!riding&&!inspection&&!activePerson&&!studioModal" class="portal-context" @click="enterLegacy">{{portalNotice||portalText.enter}} <kbd>E</kbd></button>
  <TouchControls v-if="ready&&touchMode&&!duneMenu&&!map&&!settings&&!overview&&!riding&&!inspection&&!activePerson&&!studioModal" :label="navCopy.keys" help="" jump-label="↑" @move="(x,z,fast)=>look?.analog(x,z,fast)" @jump="requestJump"/>
  <p v-if="mouseUnavailable" class="arrival-mouse-note" role="status">{{navCopy.cameraError}}</p>
  <EntityConversation v-if="activePerson" :entity="activePerson" :locale="lang" :messages="encounter.messages.value" :pending="encounter.pending.value" :error="encounter.error.value" @ask="q=>encounter.ask(q,lang)" @close="closeEncounter"/>
  <details v-if="activity?.inRoom && lightState" class="room-activity light-console" @toggle="lightPanelToggle" @keydown.esc="($event.currentTarget as HTMLDetailsElement).open=false">
   <summary>{{activityText.lights}}</summary>
   <label><input v-model="lightState.power" type="checkbox" @change="saveLights">{{activityText.power}}</label>
   <label>{{activityText.palette}} <select v-model="lightState.palette" @change="saveLights"><option v-for="p in palettes" :key="p" :value="p">{{activityText[p]}}</option></select></label>
   <label>{{activityText.pattern}} <select v-model="lightState.pattern" @change="saveLights"><option v-for="p in patterns" :key="p" :value="p">{{activityText[p]}}</option></select></label>
   <label>{{activityText.speed}} <input v-model.number="lightState.speed" type="range" min="0.15" max="2" step="0.05" @input="saveLights"></label>
   <button @click="activity?.show?world?.home?.activities.stopShow():world?.home?.activities.startShow()">{{activity?.show?activityText.stopShow:activityText.startShow}}</button>
   <div class="scene-presets"><button v-for="p in presets" :key="p" :aria-pressed="lightState.preset===p" @click="setLights(p)">{{activityText[p]}}</button></div>
   <label v-for="g in groups" :key="g"><input v-model="lightState[g]" type="checkbox" @change="saveLights">{{activityText[g]}}</label>
   <label>{{activityText.brightness}} <input v-model.number="lightState.brightness" type="range" min="0" max="1" step="0.05" @input="saveLights"></label>
   <label>{{activityText.color}} <input v-model="lightState.color" type="color" @input="saveLights"></label>
   <button @click="toggleMoon">{{activityText.mobile}}</button>
  </details>
  <div v-if="activity?.inPlay&&(activity.near||activity.held||basketballEngaged)" class="basketball-ui" :class="{'is-aiming':activity.held}">
   <div v-if="activity.held" class="aim-instructions">{{touchMode?companionText.touchBasket:aimFallback?activityText.fallback:activityText.help}}</div>
   <div v-if="activity.held" class="ball-reticle" aria-hidden="true">＋<meter min="0" max="1" :value="activity.charge"/></div>
   <div class="basketball-status">
    <button v-if="!activity.held" @click="resetBall">{{activityText.reset}}</button>
    <button v-if="activity.near&&!activity.done" class="ball-pickup" @click="pickupBall">{{activityText.pickup}}</button>
    <button v-if="activity.held&&touchMode" @pointerdown.stop.prevent="(e)=>{(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);world?.home?.activities.startCharge()}" @pointerup.stop.prevent="throwBall" @pointercancel="world?.home?.activities.cancelCharge()" @lostpointercapture="world?.home?.activities.cancelCharge()">{{companionText.shoot}}</button>
    <p v-if="activity.held" class="sr-only">{{activityText.charge}} {{Math.round(activity.charge*100)}}%</p>
    <p v-if="activity.success||activity.done" role="status">{{activity.done?activityText.done:activityText.success}}</p>
    <details v-if="!activity.held" class="basketball-options"><summary>{{activity.round?activityText.round:activityText.free}} · {{activityText.score}} {{activity.score}} · {{activityText.shots}} {{activity.shots}}{{activity.round?' / 5':''}}</summary>
     <p>{{activityText.ready}}</p><button @click="basketballMode(true)">{{activityText.round}}</button><button @click="basketballMode(false)">{{activityText.free}}</button>
    </details>
    <span v-else>{{activityText.score}} {{activity.score}} · {{activityText.shots}} {{activity.shots}}{{activity.round?' / 5':''}}</span>
   </div>
  </div>
  <section v-if="inspection" class="home-inspection" role="dialog" aria-modal="true" :aria-label="inspection.title" @keydown.tab.prevent="host?.querySelector<HTMLButtonElement>('.home-close')?.focus()"><button class="home-close" @click="closeInspection">{{ homeText.close }}</button><h2>{{ inspection.title }}</h2><img v-if="inspection.person && inspection.status==='ready'" :src="photoAssets[inspection.person]" :alt="inspection.title"><p>{{ inspection.body }}</p></section>
  <pre v-if="debug" class="debug">{{ debugState }}</pre>
  <TreeMap v-if="map" :current="current" :visited="visited" :language="lang" :busy="riding" :position="marker" @close="toggleMap" @travel="travelTo"/>
 </main>
</template>
<style scoped>
.dune-context{position:absolute;z-index:3;right:max(18px,env(safe-area-inset-right));bottom:calc(max(20px,env(safe-area-inset-bottom)) + 74px);display:grid;justify-items:end;gap:.45rem;width:max-content;max-width:calc(100vw - 28px)}
.dune-context .arrival-context{position:static;transform:none;width:max-content;max-width:100%}
.dune-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.3rem;max-height:47dvh;overflow:auto;background:#203332f2;border:1px solid #d9e2d3bb;border-radius:12px;padding:.45rem}
.dune-actions button{min-height:44px;padding:.35rem .65rem;background:#304b48;border-radius:7px;font:inherit;font-size:.84rem;text-align:left}
.dune-actions button:focus-visible{outline:2px solid #f9d595;outline-offset:-2px}
.dune-context.dune-touch{right:max(14px,env(safe-area-inset-right));max-width:calc(100vw - 154px)}
.dune-touch .dune-actions{grid-template-columns:minmax(0,1fr)}
.dune-notice{position:absolute;z-index:4;top:1rem;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 28px);padding:.5rem .85rem;border-radius:9px;background:#203332f2;text-align:center;pointer-events:none}

.world-transition{position:absolute;inset:0;background:#142c40;z-index:100;display:grid;place-items:center;animation:portalFade .45s ease both}.portal-context{position:absolute;bottom:5rem;left:50%;transform:translateX(-50%);padding:1rem;background:#142c40ed;border:1px solid #dbc9a5;border-radius:8px;z-index:5}@keyframes portalFade{from{opacity:0}to{opacity:1}}

.world-dock{position:absolute;z-index:3;inset:auto 0 max(20px,env(safe-area-inset-bottom)) 0;display:grid;justify-items:center;gap:.5rem;pointer-events:none}
.world-dock .arrival-tools{position:relative;inset:auto;transform:none;pointer-events:auto}
.flight-controls{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;align-items:center;text-align:center;background:#142c40ed;padding:.5rem .65rem;border-radius:.5rem;max-width:calc(100vw - 24px);font-size:.875rem;pointer-events:auto}
.flight-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.25rem}
.flight-actions button{min-width:44px;min-height:44px;padding:.35rem .5rem;touch-action:none;border:1px solid #dbc9a5;border-radius:.3rem}
.flight-actions button:focus-visible{outline:2px solid #f9d595;outline-offset:2px}
@media(max-width:600px){.world-dock{bottom:max(16px,env(safe-area-inset-bottom))}.flight-controls{width:max-content}.flight-controls>span{width:100%}}

.world-language{position:relative}.world-language summary{display:flex;align-items:center;gap:4px;cursor:pointer;min-height:44px;padding:0 8px;list-style:none}.world-language summary::-webkit-details-marker{display:none}.world-language summary:focus-visible{outline:2px solid #f9d595}.world-language>div{position:absolute;right:0;bottom:calc(100% + 8px);display:flex;padding:5px;background:#182e42;border:1px solid #dbc9a5;border-radius:8px}.world-language button{min-width:44px;min-height:44px}.world-language button[aria-pressed=true]{background:#596e72;color:#fff3d2}

.room-activity{position:absolute;left:1rem;bottom:5rem;width:min(25rem,85vw);padding:.75rem 1rem;background:#162b3aee;border:1px solid #c7b091;border-radius:12px;max-height:65vh;overflow:auto}.room-activity select{font:inherit;color:inherit;background:#304b60;padding:.35rem;border-radius:5px}.room-activity summary,.basketball-options summary{cursor:pointer}.room-activity label{display:inline-flex;align-items:center;gap:.4rem;margin:.4rem}.room-activity button,.basketball-ui button{font:inherit;margin:.25rem;padding:.45rem .65rem;color:inherit;background:#304b60;border:1px solid #c7b091;border-radius:7px}.room-activity button[aria-pressed=true]{background:#5a416e;border-color:#f6d8a8}.basketball-ui{position:absolute;inset:0;pointer-events:none}.basketball-status{position:absolute;left:50%;bottom:5.5rem;transform:translateX(-50%);width:min(34rem,88vw);text-align:center}.basketball-status>*,.aim-instructions{background:#162b3aee;border-radius:10px;padding:.6rem}.basketball-status button,.basketball-options{pointer-events:auto}.aim-instructions{position:absolute;left:50%;top:6rem;transform:translateX(-50%);max-width:36rem;width:80%;text-align:center}.ball-reticle{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:1.5rem;text-shadow:0 1px 3px #000}.ball-reticle meter{display:block;position:absolute;top:2.3rem;left:50%;transform:translateX(-50%);width:7rem;height:1rem}

.home-inspection{position:absolute;inset:5vh auto auto 50%;transform:translateX(-50%);width:min(90vw,560px);max-height:85vh;overflow:auto;box-sizing:border-box;padding:1.5rem;background:#182e42fa;border:1px solid #dbc9a5;border-radius:12px}.home-inspection img{display:block;max-width:100%;max-height:57vh;width:auto;margin:1rem auto;object-fit:contain}.home-inspection h2{font:400 1.7rem Georgia,serif}.home-close{float:right}.station-label{position:absolute;transform:translate(-50%,-100%);pointer-events:none;padding:.35rem .7rem;background:#142c40ed;border-bottom:2px solid #f9d595;color:#fff3d2;font-size:16px}.debug{position:absolute;right:1rem;top:13rem;pointer-events:none;background:#102235ee;padding:1rem;font:13px/1.4 monospace;white-space:pre-wrap}.tree-preview{position:fixed;inset:0;background:#263f54;color:#f4f2e9;font:16px/1.5 system-ui;overflow:hidden}.tree-preview :deep(canvas){display:block;width:100%;height:100%;touch-action:none;outline:none}.arrival-tools svg{width:20px;height:20px}.arrival-controls{color:#383b38}.arrival-context kbd{font:inherit}.notice{position:absolute;inset:40% 15%;text-align:center;background:#182e42;padding:2rem}.home-close{font:inherit;padding:.6rem;border:1px solid #dbc9a5;background:#182e42;color:inherit;border-radius:6px}.tree-preview :deep(.arrival-touch p:empty){display:none}
</style>
