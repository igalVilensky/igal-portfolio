import {islands,islandById,onGround,type IslandId} from './topology';
import * as T from 'three';
export const discoveryKey='arrival-tree-visited';
export function readDiscovery(raw:string|null):Set<IslandId>{
 const found=new Set<IslandId>(['malkhut']);
 try{const parsed=JSON.parse(raw||'[]');const values=Array.isArray(parsed)?parsed:parsed?.visited;
 if(Array.isArray(values))for(const id of values)if(islands.some(i=>i.id===id))found.add(id as IslandId);}catch{}
 return found;
}
export function mergeDiscovery(a:Iterable<IslandId>,b:Iterable<IslandId>){return new Set<IslandId>([...a,...b]);}
export function fastTravelDestination(id:IslandId,visited:ReadonlySet<IslandId>,busy:boolean){
 if(busy||!visited.has(id))return undefined;
 const island=islands.find(i=>i.id===id);if(!island)return undefined;
 const point=new T.Vector3(...islandById(id).spawn);
 return onGround(island,point,2)?point:undefined;
}
