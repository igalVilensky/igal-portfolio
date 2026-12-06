import type {DuneAction} from './terrarium';
import type {Locale} from '../topology';

export const duneCopy:Record<Locale,Record<DuneAction|'context'|'held'|'returnFirst',string>>={
 en:{context:'Dune’s terrarium',held:'Holding Dune',open:'Open door',close:'Close door',lampOn:'Turn on basking lamp',lampOff:'Turn off basking lamp',feed:'Release crickets',refill:'Refill water',pet:'Gently pet Dune',pickup:'Pick up Dune',return:'Return Dune to the terrarium',returnFirst:'Return Dune to her terrarium first.'},
 de:{context:'Dunes Terrarium',held:'Dune auf der Hand',open:'Tür öffnen',close:'Tür schließen',lampOn:'Wärmelampe einschalten',lampOff:'Wärmelampe ausschalten',feed:'Heimchen freilassen',refill:'Wasser nachfüllen',pet:'Dune sanft streicheln',pickup:'Dune hochnehmen',return:'Dune ins Terrarium setzen',returnFirst:'Setze Dune zuerst in ihr Terrarium zurück.'},
 ru:{context:'Террариум Дюны',held:'Дюна на руках',open:'Открыть дверцу',close:'Закрыть дверцу',lampOn:'Включить лампу обогрева',lampOff:'Выключить лампу обогрева',feed:'Выпустить сверчков',refill:'Долить воду',pet:'Осторожно погладить Дюну',pickup:'Взять Дюну на руки',return:'Вернуть Дюну в террариум',returnFirst:'Сначала верните Дюну в террариум.'},
};
