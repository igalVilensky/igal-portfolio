import type {Locale} from '../topology';
export type PersonId='igal'|'anastasia'|'amelia'|'nataniel'|'adriel';
export type Rect=readonly [number,number,number,number]; // min X, max X, min Z, max Z
export const upperHeight=4.2;
export const stair={x:.7,width:2.4,startZ:12,endZ:2.88,steps:24,rise:.175,tread:.38};
/** Shared by the physical visitor disk and all protected furniture approach zones. */
export const playerRadius=.32;
export const photoAssets:Record<PersonId,string>={igal:'/arrival-lab/family/igal.jpg',anastasia:'/arrival-lab/family/anastasia.jpg',amelia:'/arrival-lab/family/amelia.jpg',nataniel:'/arrival-lab/family/nataniel.jpg',adriel:'/arrival-lab/family/adriel.jpg'};
export interface Doorway {id:string;level:-1|0|1|2;axis:'x'|'z';center:readonly [number,number];width:number;connects:readonly [string,string];}
export const homeDoorways:Doorway[]=[
 {id:'cellar-access',level:-1,axis:'z',center:[-2.65,12.8],width:2.4,connects:['cellar','hall']},
 {id:'loft-access',level:2,axis:'z',center:[-2.65,13.3],width:2.4,connects:['loft','hall']},
 {id:'guest-wc-door',level:0,axis:'z',center:[-6,-1],width:1.75,connects:['guest-wc','hall']},
 {id:'entrance',level:0,axis:'z',center:[0,14],width:3.2,connects:['outside','hall']},
 {id:'courtyard',level:0,axis:'z',center:[0,-5],width:2.4,connects:['hall','garden']},
 {id:'terrace',level:0,axis:'x',center:[18,5],width:2.4,connects:['family','outside']},
 ...([0,1] as const).flatMap(level=>[
 {id:`north-west-${level}`,level,axis:'z' as const,center:[-10,-3] as const,width:2.2,connects:['hall',level===0?'reflection':'igal'] as const},
 {id:`north-east-${level}`,level,axis:'z' as const,center:[13,-3] as const,width:2.2,connects:['hall',level===0?'shared-bedroom':'nataniel'] as const},
 {id:`south-west-${level}`,level,axis:'z' as const,center:[-10,3] as const,width:2.2,connects:['hall',level===0?'play':'amelia'] as const},
 {id:`south-east-${level}`,level,axis:'z' as const,center:[6.5,3] as const,width:2.4,connects:['hall',level===0?'family':'adriel'] as const},
 {id:`bath-${level}`,level,axis:'z' as const,center:[6.5,-8] as const,width:1.9,connects:['bath-hall',level===0?'bath':'washroom'] as const},
 ]),
];
/** Both sides, including a full body radius beyond the opening and 1.5 m approach. */
export function doorwayClearance(d:Doorway):Rect {const [x,z]=d.center,half=d.width/2+playerRadius,depth=1.5+playerRadius;return d.axis==='z'?[x-half,x+half,z-depth,z+depth]:[x-depth,x+depth,z-half,z+half];}
export interface HomeRoom {id:string;level:-1|0|1|2;floor:-1|0|1|2;function:string;principal:boolean;personal:boolean;bounds:Rect;entry:readonly [number,number];doorways:Doorway[];names:Record<Locale,string>;owners:readonly PersonId[];portraits:{owner:PersonId;asset:string}[];}
export const defaultOwnership:Record<string,readonly PersonId[]>={family:['igal','anastasia','amelia','nataniel','adriel'],reflection:['anastasia'],play:['nataniel','adriel'],'shared-bedroom':['anastasia','nataniel','adriel'],igal:['igal'],amelia:['amelia'],nataniel:['nataniel'],adriel:['adriel']};
export function homeRooms():HomeRoom[]{
 const definitions:{id:string;level:-1|0|1|2;function:string;personal:boolean;principal:boolean;bounds:Rect;entry:readonly [number,number];names:Record<Locale,string>}[]=[
 {id:'cellar',level:-1,function:'storage',personal:false,principal:false,bounds:basementBounds,entry:[-2.65,12.8],names:{en:'Basement workshop',de:'Kellerwerkstatt',ru:'Мастерская в подвале'}},
 {id:'loft',level:2,function:'attic',personal:false,principal:false,bounds:atticBounds,entry:[-2.65,13.3],names:{en:'Attic',de:'Dachboden',ru:'Чердак'}},
 {id:'guest-wc',level:0,function:'toilet',personal:false,principal:false,bounds:[-8,-4,-1,3],entry:[-6,-1],names:{en:'Guest WC',de:'Gäste-WC',ru:'Гостевой туалет'}},
 {id:'family',level:0,function:'living-kitchen-dining',personal:false,principal:true,bounds:[4,18,3,14],entry:[6.5,3],names:{en:'Family living · kitchen · dining',de:'Familienwohnen · Küche · Essen',ru:'Гостиная · кухня · столовая'}},
 {id:'reflection',level:0,function:'reflection-studio',personal:true,principal:true,bounds:[-18,-4,-14,-3],entry:[-10,-3],names:{en:'Anastasia · reflection studio',de:'Anastasia · Reflexionsraum',ru:'Анастасия · комната размышлений'}},
 {id:'play',level:0,function:'shared-playroom',personal:false,principal:true,bounds:[-18,-4,3,14],entry:[-10,3],names:{en:'Children’s playroom',de:'Spielzimmer',ru:'Детская игровая'}},
 {id:'shared-bedroom',level:0,function:'shared-family-bedroom',personal:false,principal:true,bounds:[9,18,-14,-3],entry:[13,-3],names:{en:'Anastasia · Nataniel · Adriel · shared bedroom',de:'Anastasia · Nataniel · Adriel · gemeinsames Schlafzimmer',ru:'Анастасия · Натаниэль · Адриэль · общая спальня'}},
 {id:'igal',level:1,function:'office-bedroom',personal:true,principal:true,bounds:[-18,-4,-14,-3],entry:[-10,-3],names:{en:'Igal · study and bedroom',de:'Igal · Arbeits- und Schlafzimmer',ru:'Игаль · кабинет и спальня'}},
 {id:'nataniel',level:1,function:'child-bedroom',personal:true,principal:true,bounds:[9,18,-14,-3],entry:[13,-3],names:{en:'Nataniel · bedroom',de:'Nataniel · Schlafzimmer',ru:'Натаниэль · спальня'}},
 {id:'amelia',level:1,function:'teen-bedroom',personal:true,principal:true,bounds:[-18,-4,3,14],entry:[-10,3],names:{en:'Amelia · bedroom',de:'Amelia · Schlafzimmer',ru:'Амелия · спальня'}},
 {id:'adriel',level:1,function:'child-bedroom',personal:true,principal:true,bounds:[4,18,3,14],entry:[6.5,3],names:{en:'Adriel · bedroom',de:'Adriel · Schlafzimmer',ru:'Адриэль · спальня'}},
 ...([0,1] as const).map(level=>({id:level===0?'bath':'washroom',level,function:'bathroom',personal:false,principal:false,bounds:[4,9,-14,-8] as Rect,entry:[6.5,-8] as const,names:level===0?{en:'Family bathroom',de:'Familienbad',ru:'Семейная ванная'}:{en:'Upstairs bathroom',de:'Bad im Obergeschoss',ru:'Ванная наверху'}})),
 ];
 return definitions.map(r=>({...r,floor:r.level,owners:defaultOwnership[r.id]||[],portraits:(defaultOwnership[r.id]||[]).map(owner=>({owner,asset:photoAssets[owner]})),doorways:homeDoorways.filter(d=>d.level===r.level&&d.connects.includes(r.id))}));
}
/** Single, non-overlapping upper slab: courtyard notch north and stair/living notch south. */
export const upperOutline:readonly (readonly [number,number])[]=[[-18,-14],[-4,-14],[-4,-5],[4,-5],[4,-14],[18,-14],[18,14],[4,14],[4,3],[-4,3],[-4,14],[-18,14]];
export const personNames:Record<PersonId,string>={igal:'Igal',anastasia:'Anastasia',amelia:'Amelia',nataniel:'Nataniel',adriel:'Adriel'};
export const homeCopy={
 en:{curtainsOpen:'Open curtains',curtainsClose:'Close curtains',title:'The House of Harmony',inspect:'Inspect',close:'Close',photo:'Existing family portrait',garden:'Courtyard garden',gardenBody:'An open-air garden at the heart of the house. The gallery and family rooms look onto the same tree.',workspace:'Software · AI · creative work',workspaceBody:'A quiet workspace for software development, AI and automation, with a separate place to rest.',game:'Reflection table',gameBody:'A wooden reflection board, inspired by the psychological games already represented in Anastasia’s existing room.',blocks:'Building blocks',blocksBody:'Rearrange the wooden shapes.',portraitMissing:'Portrait unavailable. Reload to retry.',return:'Return to Tiferet entrance',directions:'The timber entrance faces the island plaza. Upstairs: follow the oak staircase beside the living room.'},
 de:{curtainsOpen:'Vorhänge öffnen',curtainsClose:'Vorhänge schließen',title:'Das Haus der Harmonie',inspect:'Ansehen',close:'Schließen',photo:'Vorhandenes Familienporträt',garden:'Innenhofgarten',gardenBody:'Ein offener Garten im Herzen des Hauses. Galerie und Familienräume blicken auf denselben Baum.',workspace:'Software · KI · kreatives Arbeiten',workspaceBody:'Ein ruhiger Arbeitsplatz für Softwareentwicklung, KI und Automatisierung mit einem eigenen Ruhebereich.',game:'Reflexionstisch',gameBody:'Ein hölzernes Reflexionsbrett, inspiriert von den psychologischen Spielen in Anastasias bestehendem Zimmer.',blocks:'Bausteine',blocksBody:'Ordne die Holzformen neu an.',portraitMissing:'Porträt nicht verfügbar. Zum Wiederholen neu laden.',return:'Zum Eingang auf Tiferet',directions:'Der Holzeingang liegt zum Inselplatz. Nach oben führt die Eichentreppe neben dem Wohnzimmer.'},
 ru:{curtainsOpen:'Открыть шторы',curtainsClose:'Закрыть шторы',title:'Дом гармонии',inspect:'Рассмотреть',close:'Закрыть',photo:'Существующий семейный портрет',garden:'Сад во внутреннем дворе',gardenBody:'Открытый сад в сердце дома. Галерея и семейные комнаты обращены к одному дереву.',workspace:'Программирование · ИИ · творчество',workspaceBody:'Тихое место для разработки программ, ИИ и автоматизации с отдельной зоной отдыха.',game:'Стол для размышлений',gameBody:'Деревянное поле для размышлений, вдохновлённое психологическими играми в существующей комнате Анастасии.',blocks:'Кубики',blocksBody:'Переставьте деревянные фигуры.',portraitMissing:'Портрет недоступен. Обновите страницу для повторной загрузки.',return:'К входу на Тиферет',directions:'Деревянный вход обращён к площади острова. Наверх ведёт дубовая лестница рядом с гостиной.'},
};
export const insideRect=(x:number,z:number,r:Rect,margin=0)=>x>=r[0]-margin&&x<=r[1]+margin&&z>=r[2]-margin&&z<=r[3]+margin;
/** Gallery bridges surround a real stair/living void and the open-air courtyard. */
export const upperSurfaces:Rect[]=[[-18,-4,-14,14],[4,18,-14,14],[-18,18,-3,3],[-4,4,-5,-3]];
export const basementHeight=-3.2;
export const atticHeight=8.42;
export const basementBounds:Rect=[-8,3,3,13.8];
export const atticBounds:Rect=[-8,0,2.85,14];
export const basementOpening:Rect=[-3.85,-1.45,3.8,11.8];
export const atticOpening:Rect=[-3.85,-1.45,2.85,12.7];
/** Partition around an opening for body/ceiling collision, in the same footprint as the slab mesh. */
export function slabRegions([left,right,front,back]:Rect,[a,b,c,d]:Rect):Rect[]{
 const regions:Rect[]=[[left,a,front,back],[b,right,front,back],[a,b,front,c],[a,b,d,back]];
 return regions.filter(([x0,x1,z0,z1])=>x0<x1&&z0<z1);
}
export const groundBounds:Rect=[-18,18,-14,14];
export const groundSlabRegions=slabRegions(groundBounds,basementOpening);
export const atticSlabRegions=slabRegions(atticBounds,atticOpening);
export const houseFlights=[
 {id:'main',bounds:[stair.x,stair.x+stair.width,stair.endZ,stair.startZ] as Rect,low:0,high:upperHeight,steps:24,ascendingZ:false},
 {id:'cellar',bounds:basementOpening,low:basementHeight,high:0,steps:19,ascendingZ:false},
 {id:'loft',bounds:atticOpening,low:upperHeight,high:atticHeight,steps:24,ascendingZ:true},
];
export function treadHeight(f:typeof houseFlights[number],z:number){
 const [, , a,b]=f.bounds;
 const fraction=(f.ascendingZ?z-a:b-z)/(b-a);
 return f.low+Math.min(f.steps,Math.max(0,Math.ceil(fraction*f.steps)))*(f.high-f.low)/f.steps;
}
export const houseLevels=[
 {id:-1,y:basementHeight,surfaces:[basementBounds]},
 {id:0,y:0,surfaces:[] as Rect[],opening:basementOpening},
 {id:1,y:upperHeight,surfaces:upperSurfaces},
 {id:2,y:atticHeight,surfaces:[atticBounds],opening:atticOpening},
];
export function localSupport(x:number,z:number,feet:number){
 for(const f of houseFlights)if(insideRect(x,z,f.bounds)){
  const height=treadHeight(f,z);
  if(Math.abs(feet-height)<.42)return height;
 }
 for(const level of [...houseLevels].reverse()){
  if(level.id===0||(level.id===-1&&feet>-.35)||feet<level.y-.6||!level.surfaces.some(r=>insideRect(x,z,r)))continue;
  if(level.opening&&insideRect(x,z,level.opening))continue;
  return level.y;
 }
 if(insideRect(x,z,basementOpening))return basementHeight;
 return 0;
}
