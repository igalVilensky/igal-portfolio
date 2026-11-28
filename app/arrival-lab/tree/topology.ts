import * as T from 'three';
export type Locale = 'en'|'de'|'ru';
export type IslandId = 'keter'|'chokhmah'|'binah'|'chesed'|'gevurah'|'tiferet'|'netzach'|'hod'|'yesod'|'malkhut';
export interface Island {id:IslandId; hebrew:string; names:Record<Locale,string>; descriptions:Record<Locale,string>; position:[number,number,number]; radius:number; sides:number; stretch:number; color:string; role:string; map:[number,number]; connections:string[]; spawn:[number,number,number]; stations:Record<string,[number,number,number]>; future:string;}
const rows:[IslandId,string,string,string,string,number,number,number,number,number,string,string][]=[
 ['keter','כתר','Keter','Keter','Кетер',0,-1000,55,48,1,'#e7e8db','Quiet culmination'],
 ['chokhmah','חכמה','Chokhmah','Chochma','Хохма',270,-790,78,7,.88,'#badbe0','Creation pavilion'],
 ['binah','בינה','Binah','Bina','Бина',-270,-790,80,8,1,'#c6c5df','Living Archive'],
 ['chesed','חסד','Chesed','Chesed','Хесед',270,-490,66,32,1,'#a9cabb','Family garden'],
 ['gevurah','גבורה','Gevurah','Gewura','Гвура',-270,-490,64,6,1,'#ccafa6','Structured choices'],
 ['tiferet','תפארת','Tiferet','Tiferet','Тиферет',0,-370,105,48,1,'#e0d5b5','Future family home'],
 ['netzach','נצח','Netzach','Nezach','Нецах',270,-100,80,9,.9,'#aac8c4','Movement promenade'],
 ['hod','הוד','Hod','Hod','Ход',-270,-100,65,8,1,'#b7c3d6','Memory terraces'],
 ['yesod','יסוד','Yesod','Jessod','Йесод',0,80,68,40,.92,'#c0c9df','Communication nexus'],
 ['malkhut','מלכות','Malkhut','Malchut','Малхут',0,340,58,10,1,'#d4c5ac','Arrival Gateway'],
];
const concepts:Record<Locale,string[]>={en:['Will · source','Wisdom · insight','Understanding · structure','Kindness · generosity','Strength · boundaries','Beauty · harmony','Endurance · movement','Acknowledgment · expression','Foundation · connection','Manifestation · arrival'],de:['Wille · Ursprung','Weisheit · Einsicht','Verständnis · Struktur','Güte · Großzügigkeit','Stärke · Grenzen','Schönheit · Harmonie','Ausdauer · Bewegung','Anerkennung · Ausdruck','Fundament · Verbindung','Manifestation · Ankunft'],ru:['Воля · исток','Мудрость · озарение','Понимание · структура','Доброта · щедрость','Сила · границы','Красота · гармония','Стойкость · движение','Признание · выражение','Основа · связь','Воплощение · прибытие']};
export const islands:Island[]=rows.map((r,i)=>({id:r[0],hebrew:r[1],names:{en:r[2],de:r[3],ru:r[4]},descriptions:{en:concepts.en[i]!,de:concepts.de[i]!,ru:concepts.ru[i]!},position:[r[5],0,r[6]],radius:r[7],sides:r[8],stretch:r[9],color:r[10],role:r[11],future:r[11],map:[50+r[5]/8,8+(r[6]+1000)/16],connections:[],spawn:[r[5],1.65,r[6]+(r[0]==='malkhut'?-14:20)],stations:{}}));
export const islandById=(id:IslandId)=>islands.find(i=>i.id===id)!;
const pairs:[IslandId,IslandId][]=[['malkhut','yesod'],['yesod','hod'],['yesod','netzach'],['hod','tiferet'],['netzach','tiferet'],['tiferet','chesed'],['tiferet','gevurah'],['chesed','chokhmah'],['gevurah','binah'],['chokhmah','keter'],['binah','keter']];
export const routes=pairs.map(([from,to])=>{
 const a=islandById(from),b=islandById(to),dir=new T.Vector3(...b.position).sub(new T.Vector3(...a.position)).normalize();
 const start=new T.Vector3(...a.position).addScaledVector(dir,a.radius*.70).setY(1.65);
 const end=new T.Vector3(...b.position).addScaledVector(dir,-b.radius*.70).setY(1.65);
 const id=`${from}-${to}`;a.connections.push(id);b.connections.push(id);a.stations[id]=start.toArray();b.stations[id]=end.toArray();
 // Straight horizontal projections keep the planar graph clear; vertical lifts clear cliff rims.
 const p=start.clone().lerp(end,.22).setY(24),q=start.clone().lerp(end,.78).setY(24);
 const curve=new T.CubicBezierCurve3(start,p,q,end);curve.arcLengthDivisions=400;curve.updateArcLengths();
 return {id,from,to,start,end,curve,length:curve.getLength(),duration:Math.max(7,curve.getLength()/32)};
});
export type Route=typeof routes[number];
export function onGround(island:Island,p:T.Vector3,margin=1){
 // Conservative inscribed ellipse: the visible polygon always encloses the walkable region.
 const r=island.radius*Math.cos(Math.PI/island.sides)-margin;
 return ((p.x-island.position[0])/r)**2+((p.z-island.position[2])/(r*island.stretch))**2<=1;
}
export const progress=(t:number)=>{t=T.MathUtils.clamp(t,0,1);return t*t*t*(10+t*(-15+6*t));};
