type VoiceLike={lang:string;localService:boolean;default:boolean};

export function russianText(text:string):string{
 // Read only Cyrillic words. Never send a translation or Italian annotation to TTS.
 return (text.match(/[А-Яа-яЁё][А-Яа-яЁё\u0300-\u036f]*(?:[ \t]+[А-Яа-яЁё][А-Яа-яЁё\u0300-\u036f]*)*[?!.,…]?/g)||[]).join('. ').trim();
}

export function chooseRussianVoice<T extends VoiceLike>(voices:T[]):T|undefined{
 return voices.filter(v=>/^ru(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>Number(b.localService)-Number(a.localService)||Number(b.default)-Number(a.default))[0];
}

export function speechError(code:string){
 if(code==='not-allowed')return 'Il browser ha bloccato l’audio. Tocca di nuovo Ascolta per riprovare.';
 if(code==='network')return 'La voce richiede una connessione. Controlla Internet e riprova.';
 if(code==='language-unavailable'||code==='voice-unavailable')return 'Voce russa non disponibile. Aggiungi una voce russa nelle impostazioni vocali del dispositivo e ricarica la pagina.';
 return 'Non è stato possibile riprodurre l’audio. Controlla il volume o prova un altro browser.';
}
