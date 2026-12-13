import * as T from 'three';
import {islandById,routes,type IslandId} from './topology';
export interface BoardingContext {island:IslandId;position:T.Vector3;owner:string;map:boolean;overview:boolean;airborne:boolean;ready:boolean;editing?:boolean;arrivalStation?:boolean;}
/** Prompt, diagnostics and activation all use this same live eligibility result. */
export function boardingState(c:BoardingContext){
 const island=islandById(c.island);
 const nearest=routes.filter(r=>r.from===c.island||r.to===c.island).map(route=>({route,anchor:new T.Vector3(...island.stations[route.id]!)})).map(s=>({...s,distance:c.position.distanceTo(s.anchor)})).sort((a,b)=>a.distance-b.distance)[0];
 const reason=!c.ready?'not-ready':c.owner!=='walk'?'passenger':c.map?'map-open':c.overview?'overview':c.airborne?'airborne':c.editing?'ui-focus':c.arrivalStation?'arrival-platform':!nearest?'no-station':nearest.distance>3?'outside-platform':'ready';
 return {nearest,destination:nearest?(nearest.route.from===c.island?nearest.route.to:nearest.route.from):undefined,accepted:reason==='ready',reason};
}
/** UI retains ownership of text/editing keys; E is otherwise an explicit world command. */
export function acceptsWorldKey(target:EventTarget|null){
 const element=target as HTMLElement|null;
 return !element?.closest?.('input,textarea,select,[contenteditable=true],[role=dialog]');
}
