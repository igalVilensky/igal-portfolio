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
export type LetterCategory='mother'|'double'|'simple';
export interface PathDefinition {
 readonly id:string; readonly from:IslandId; readonly to:IslandId;
 readonly letter:{readonly hebrew:string;readonly name:string;readonly category:LetterCategory};
 readonly geometry:{readonly fromAngle?:number;readonly toAngle?:number};
 readonly effect?:{readonly preset:string};
}
// Ari mapping: Levi (2009), Figure 2, printed p.959. See the milestone source audit.
// IDs for the original eleven paths remain stable. Angles are world X/Z radians.
const path=(from:IslandId,to:IslandId,hebrew:string,name:string,category:LetterCategory,fromAngle?:number,toAngle?:number):PathDefinition=>({id:`${from}-${to}`,from,to,letter:{hebrew,name,category},geometry:{fromAngle,toAngle}});
export const paths:readonly PathDefinition[]=[
 path('malkhut','yesod','ת','Tav','double'),
 path('yesod','hod','ל','Lamed','simple'),
 path('yesod','netzach','נ','Nun','simple'),
 path('hod','tiferet','ס','Samekh','simple'),
 path('netzach','tiferet','י','Yod','simple'),
 path('tiferet','chesed','ח','Chet','simple'),
 path('tiferet','gevurah','צ','Tzadi','simple'),
 path('chesed','chokhmah','ב','Bet','double'),
 path('gevurah','binah','ג','Gimel','double'),
 path('chokhmah','keter','ה','Heh','simple'),
 path('binah','keter','ו','Vav','simple'),
 path('chokhmah','binah','ש','Shin','mother'),
 path('chesed','gevurah','א','Alef','mother'),
 path('netzach','hod','מ','Mem','mother'),
 path('keter','tiferet','ד','Dalet','double',Math.PI/2,Math.PI),
 path('chesed','netzach','כ','Kaf','double'),
 path('gevurah','hod','פ','Peh','double'),
 path('tiferet','yesod','ר','Resh','double'),
 path('chokhmah','gevurah','ז','Zayin','simple',2.7,-.65),
 path('chokhmah','tiferet','ט','Tet','simple',2.15,-.9),
 path('binah','chesed','ק','Kuf','simple',.45,-2.5),
 path('binah','tiferet','ע','Ayin','simple',1.05,-2.25),
];
export function destinationFor(path:Pick<PathDefinition,'from'|'to'>,from:IslandId):IslandId|undefined{return path.from===from?path.to:path.to===from?path.from:undefined;}
export function destinationLabel(path:Pick<PathDefinition,'from'|'to'>,from:IslandId,locale:Locale){const id=destinationFor(path,from);return id?islandById(id).names[locale]:undefined;}
export type FlightConfig={minSpeed:number;maxSpeed:number;distanceSpeed:number;minAcceleration:number;maxAcceleration:number};
export const defaultFlightConfig:Readonly<FlightConfig>={minSpeed:30,maxSpeed:64,distanceSpeed:1.35,minAcceleration:.9,maxAcceleration:2.6};
export const routes=paths.map(definition=>{
 const {id,from,to,geometry}=definition,a=islandById(from),b=islandById(to);
 const dir=new T.Vector3(...b.position).sub(new T.Vector3(...a.position)).normalize();
 const anchor=(i:Island,d:T.Vector3,angle?:number)=>new T.Vector3(...i.position).addScaledVector(angle===undefined?d:new T.Vector3(Math.cos(angle),0,Math.sin(angle)),i.radius*.70).setY(1.65);
 const start=anchor(a,dir,geometry.fromAngle),end=anchor(b,dir.clone().negate(),geometry.toAngle);
 a.connections.push(id);b.connections.push(id);a.stations[id]=start.toArray();b.stations[id]=end.toArray();
 // The endpoint chord is the complete path. Station fan angles preserve safe
 // authored mouths; they do not bend, elevate or separate intersecting routes.
 const curve=new T.LineCurve3(start,end),length=curve.getLength(),flight=flightProfile(length);
 return {...definition,start,end,curve,length,flight,duration:flight.duration};
});
export type Route=typeof routes[number];
export function onGround(island:Island,p:T.Vector3,margin=1){
 // Conservative inscribed ellipse: the visible polygon always encloses the walkable region.
 const r=island.radius*Math.cos(Math.PI/island.sides)-margin;
 return ((p.x-island.position[0])/r)**2+((p.z-island.position[2])/(r*island.stretch))**2<=1;
}
export const progress=(t:number)=>{t=T.MathUtils.clamp(t,0,1);return t*t*t*(10+t*(-15+6*t));};

/** Smoothstep velocity ramps integrated analytically, with a constant cruise. */
export function flightProfile(distance:number,config:FlightConfig=defaultFlightConfig){
 const speed=Math.min(config.maxSpeed,config.minSpeed+Math.sqrt(Math.max(0,distance))*config.distanceSpeed);
 const acceleration=Math.min(config.maxAcceleration,Math.max(config.minAcceleration,Math.sqrt(Math.max(0,distance))*.09),distance/speed*.45);
 const duration=distance/speed+acceleration;
 return {speed,acceleration,duration,ramp:duration>0?acceleration/duration:0};
}
export function travelProgress(fraction:number,ramp:number){
 const t=T.MathUtils.clamp(fraction,0,1),r=T.MathUtils.clamp(ramp,.001,.499);
 const integral=(x:number)=>x*x*x*(1-x*.5);
 if(t<r)return r*integral(t/r)/(1-r);
 if(t>1-r)return 1-r*integral((1-t)/r)/(1-r);
 return (t-r*.5)/(1-r);
}
export function travelVelocity(fraction:number,ramp:number){
 const t=T.MathUtils.clamp(fraction,0,1),r=T.MathUtils.clamp(ramp,.001,.499),x=Math.min(1,t/r,(1-t)/r);
 return x*x*(3-2*x)/(1-r);
}
